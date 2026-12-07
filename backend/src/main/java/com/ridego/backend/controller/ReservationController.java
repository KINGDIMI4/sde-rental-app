package com.ridego.backend.controller;

import com.ridego.backend.service.AuthService;
import com.ridego.backend.service.EmailService;
import jakarta.servlet.http.HttpServletRequest;

import java.math.BigDecimal;
import java.sql.Types;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/reservations")
public class ReservationController {

 private static final Logger log =
         LoggerFactory.getLogger(ReservationController.class);

 private final JdbcTemplate db;
 private final AuthService auth;
 private final EmailService emailService;

 public ReservationController(
         JdbcTemplate db,
         AuthService auth,
         EmailService emailService) {

  this.db = db;
  this.auth = auth;
  this.emailService = emailService;
 }

 private String token(HttpServletRequest request) {
  String header = request.getHeader("Authorization");

  return header != null && header.startsWith("Bearer ")
          ? header.substring(7)
          : null;
 }

 @GetMapping("/mine")
 public List<Map<String, Object>> mine(HttpServletRequest request) {
  var user = auth.current(token(request));

  return db.queryForList(
          "select r.reservation_id as id,r.booking_reference as bookingReference," +
                  "r.start_date as startDate,r.end_date as endDate," +
                  "r.number_of_days as numberOfDays,r.total_price as totalPrice," +
                  "r.currency,r.status,c.brand||' '||c.model as carName," +
                  "c.slug,l.location_name as pickupLocation," +
                  "to_char(rr.returned_at,'YYYY-MM-DD\"T\"HH24:MI:SSTZH:TZM') as returnedAt " +
                  "from reservations r " +
                  "left join rentals rr on rr.reservation_id=r.reservation_id " +
                  "join cars c on c.car_id=r.car_id " +
                  "join locations l on l.location_id=r.pickup_location_id " +
                  "where r.customer_id=? order by r.created_at desc",
          ((Number) user.get("USER_ID")).longValue()
  );
 }

 @GetMapping("/{id}")
 public Map<String, Object> one(
         @PathVariable long id,
         HttpServletRequest request) {

  var user = auth.current(token(request));

  var rows = db.queryForList(
          "select r.*,c.brand||' '||c.model as car_name " +
                  "from reservations r join cars c on c.car_id=r.car_id " +
                  "where r.reservation_id=? and r.customer_id=?",
          id,
          ((Number) user.get("USER_ID")).longValue()
  );

  if (rows.isEmpty()) {
   throw new ResponseStatusException(
           HttpStatus.NOT_FOUND,
           "Reservation not found"
   );
  }

  return rows.get(0);
 }

 @PostMapping
 @Transactional
 public Map<String, Object> create(
         @RequestBody Map<String, Object> body,
         HttpServletRequest request) {

  var user = auth.current(token(request));
  long customerId = ((Number) user.get("USER_ID")).longValue();

  long carId = num(body, "carId");
  long pickupLocationId = num(body, "pickupLocationId");
  long returnLocationId = num(body, "returnLocationId");

  LocalDate start = LocalDate.parse(str(body, "startDate"));
  LocalDate end = LocalDate.parse(str(body, "endDate"));

  long days = ChronoUnit.DAYS.between(start, end);

  if (days < 1 || start.isBefore(LocalDate.now())) {
   throw new ResponseStatusException(
           HttpStatus.BAD_REQUEST,
           "Choose a future pick-up date and a return date after pick-up"
   );
  }

  var cars = db.queryForList(
          "select c.car_id,c.daily_rate,c.deposit_amount,c.status,c.location_id " +
                  "from cars c where c.car_id=? and c.is_active=1 for update",
          carId
  );

  if (cars.isEmpty()) {
   throw new ResponseStatusException(
           HttpStatus.NOT_FOUND,
           "Vehicle not found"
   );
  }

  var car = cars.get(0);

  if (!"AVAILABLE".equals(car.get("STATUS").toString())) {
   throw new ResponseStatusException(
           HttpStatus.CONFLICT,
           "Vehicle is not currently available"
   );
  }

  int overlap = db.queryForObject(
          "select count(*) from reservations where car_id=? " +
                  "and status in ('CONFIRMED','IN_PROGRESS') " +
                  "and start_date<to_date(?,'YYYY-MM-DD') " +
                  "and end_date>to_date(?,'YYYY-MM-DD')",
          Integer.class,
          carId,
          end.toString(),
          start.toString()
  );

  if (overlap > 0) {
   throw new ResponseStatusException(
           HttpStatus.CONFLICT,
           "Vehicle is already reserved for these dates"
   );
  }

  int maintenance = db.queryForObject(
          "select count(*) from maintenance where car_id=? " +
                  "and status in ('SCHEDULED','IN_PROGRESS') " +
                  "and scheduled_start<to_date(?,'YYYY-MM-DD') " +
                  "and scheduled_end>=to_date(?,'YYYY-MM-DD')",
          Integer.class,
          carId,
          end.toString(),
          start.toString()
  );

  if (maintenance > 0) {
   throw new ResponseStatusException(
           HttpStatus.CONFLICT,
           "Vehicle is scheduled for maintenance during these dates"
   );
  }

  int overdue = db.queryForObject(
          "select count(*) from rentals rr " +
                  "join reservations oldr on oldr.reservation_id=rr.reservation_id " +
                  "where oldr.car_id=? and rr.status='ACTIVE' " +
                  "and rr.returned_at is null " +
                  "and oldr.end_date<=to_date(?,'YYYY-MM-DD')",
          Integer.class,
          carId,
          start.toString()
  );

  if (overdue > 0) {
   throw new ResponseStatusException(
           HttpStatus.CONFLICT,
           "Vehicle has an overdue active rental"
   );
  }

  db.queryForObject(
          "select location_id from locations where location_id=? and is_active=1",
          Long.class,
          pickupLocationId
  );

  db.queryForObject(
          "select location_id from locations where location_id=? and is_active=1",
          Long.class,
          returnLocationId
  );

  Long insuranceId = body.get("insuranceId") == null
          ? null
          : Long.valueOf(body.get("insuranceId").toString());

  String insuranceName = null;
  BigDecimal insuranceRate = BigDecimal.ZERO;

  if (insuranceId != null) {
   var insurance = db.queryForMap(
           "select insurance_name,daily_rate " +
                   "from insurance where insurance_id=? and is_active=1",
           insuranceId
   );

   insuranceName = insurance.get("INSURANCE_NAME").toString();
   insuranceRate = (BigDecimal) insurance.get("DAILY_RATE");
  }

  BigDecimal rate = (BigDecimal) car.get("DAILY_RATE");
  BigDecimal deposit = (BigDecimal) car.get("DEPOSIT_AMOUNT");

  BigDecimal hire = rate.multiply(BigDecimal.valueOf(days));
  BigDecimal cover = insuranceRate.multiply(BigDecimal.valueOf(days));
  BigDecimal total = hire.add(cover);

  String reference = "RG-" +
          UUID.randomUUID()
                  .toString()
                  .replace("-", "")
                  .substring(0, 12)
                  .toUpperCase();

  String requestKey = UUID.randomUUID().toString().replace("-", "");

  final String insuranceNameForInsert = insuranceName;
  final BigDecimal insuranceRateForInsert = insuranceRate;

  db.update(
          "insert into reservations(" +
                  "booking_reference,request_key,customer_id,car_id,insurance_id," +
                  "pickup_location_id,return_location_id,start_date,end_date," +
                  "number_of_days,daily_rate,insurance_name,insurance_daily_rate," +
                  "hire_total,insurance_total,total_price,deposit_amount," +
                  "currency,status,customer_notes) " +
                  "values(?,?,?,?,?,?,?,to_date(?,'YYYY-MM-DD')," +
                  "to_date(?,'YYYY-MM-DD'),?,?,?,?,?,?,?,?,'EUR','CONFIRMED',?)",
          ps -> {
           ps.setString(1, reference);
           ps.setString(2, requestKey);
           ps.setLong(3, customerId);
           ps.setLong(4, carId);

           if (insuranceId == null) {
            ps.setNull(5, Types.NUMERIC);
           } else {
            ps.setLong(5, insuranceId);
           }

           ps.setLong(6, pickupLocationId);
           ps.setLong(7, returnLocationId);
           ps.setString(8, start.toString());
           ps.setString(9, end.toString());
           ps.setLong(10, days);
           ps.setBigDecimal(11, rate);

           if (insuranceNameForInsert == null) {
            ps.setNull(12, Types.VARCHAR);
           } else {
            ps.setString(12, insuranceNameForInsert);
           }

           ps.setBigDecimal(13, insuranceRateForInsert);
           ps.setBigDecimal(14, hire);
           ps.setBigDecimal(15, cover);
           ps.setBigDecimal(16, total);
           ps.setBigDecimal(17, deposit);

           Object notes = body.get("notes");

           if (notes == null) {
            ps.setNull(18, Types.VARCHAR);
           } else {
            ps.setString(18, notes.toString());
           }
          }
  );

  Map<String, Object> result = db.queryForMap(
          "select reservation_id as id," +
                  "booking_reference as bookingReference," +
                  "number_of_days as numberOfDays," +
                  "hire_total as hireTotal," +
                  "insurance_total as insuranceTotal," +
                  "total_price as totalPrice," +
                  "deposit_amount as depositAmount," +
                  "currency,status " +
                  "from reservations where booking_reference=?",
          reference
  );

  Map<String, Object> emailDetails = new HashMap<>();
  emailDetails.put("bookingReference", reference);
  emailDetails.put("totalPrice", total);
  emailDetails.put("currency", "EUR");
  emailDetails.put("days", days);

  String customerEmail = String.valueOf(user.get("EMAIL"));
  String customerName = String.valueOf(user.get("FIRST_NAME"));

  result.put("emailSent", false);

  TransactionSynchronizationManager.registerSynchronization(
          new TransactionSynchronization() {
           @Override
           public void afterCommit() {
            try {
             emailService.sendBookingConfirmation(
                     customerEmail,
                     customerName,
                     emailDetails
             );

             result.put("emailSent", true);

             log.info(
                     "Booking confirmation email sent for {}",
                     reference
             );
            } catch (Exception exception) {
             result.put("emailSent", false);

             log.error(
                     "Reservation {} was created, but confirmation email could not be sent",
                     reference,
                     exception
             );
            }
           }
          }
  );

  return result;
 }

 @PatchMapping("/{id}/cancel")
 @Transactional
 public Map<String, Object> cancel(
         @PathVariable long id,
         @RequestBody(required = false) Map<String, Object> body,
         HttpServletRequest request) {

  var user = auth.current(token(request));
  long userId = ((Number) user.get("USER_ID")).longValue();

  String reason = body == null || body.get("reason") == null
          ? "Cancelled by customer"
          : body.get("reason").toString();

  int changed = db.update(
          "update reservations set status='CANCELLED'," +
                  "cancelled_at=systimestamp,cancelled_by=?," +
                  "cancellation_reason=?,updated_at=systimestamp " +
                  "where reservation_id=? and customer_id=? " +
                  "and status='CONFIRMED' and start_date>trunc(sysdate)",
          userId,
          reason,
          id,
          userId
  );

  if (changed == 0) {
   throw new ResponseStatusException(
           HttpStatus.CONFLICT,
           "Reservation cannot be cancelled"
   );
  }

  return Map.of("message", "Reservation cancelled");
 }

 private long num(Map<String, Object> body, String key) {
  return Long.parseLong(str(body, key));
 }

 private String str(Map<String, Object> body, String key) {
  Object value = body.get(key);

  if (value == null || value.toString().isBlank()) {
   throw new ResponseStatusException(
           HttpStatus.BAD_REQUEST,
           key + " is required"
   );
  }

  return value.toString();
 }
}