
package com.ridego.backend.controller;

import com.ridego.backend.service.AuthService;
import com.ridego.backend.service.EmailService;

import jakarta.servlet.http.HttpServletRequest;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.math.BigDecimal;
import java.sql.Types;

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

 private String token(HttpServletRequest r) {
  String h = r.getHeader("Authorization");
  return h != null && h.startsWith("Bearer ")
          ? h.substring(7)
          : null;
 }

 @GetMapping("/mine")
 public List<Map<String, Object>> mine(HttpServletRequest req) {

  var u = auth.current(token(req));

  return db.queryForList(
          "select r.reservation_id as id,r.booking_reference as bookingReference," +
                  "r.start_date as startDate,r.end_date as endDate," +
                  "r.number_of_days as numberOfDays,r.total_price as totalPrice," +
                  "r.currency,r.status,c.brand||' '||c.model as carName," +
                  "c.slug,l.location_name as pickupLocation " +
                  "from reservations r " +
                  "join cars c on c.car_id=r.car_id " +
                  "join locations l on l.location_id=r.pickup_location_id " +
                  "where r.customer_id=? order by r.created_at desc",
          ((Number) u.get("USER_ID")).longValue()
  );
 }

 @GetMapping("/{id}")
 public Map<String, Object> one(
         @PathVariable long id,
         HttpServletRequest req) {

  var u = auth.current(token(req));

  var x = db.queryForList(
          "select r.*,c.brand||' '||c.model as car_name " +
                  "from reservations r join cars c on c.car_id=r.car_id " +
                  "where r.reservation_id=? and r.customer_id=?",
          id,
          ((Number) u.get("USER_ID")).longValue()
  );

  if (x.isEmpty()) {
   throw new ResponseStatusException(
           HttpStatus.NOT_FOUND,
           "Reservation not found"
   );
  }

  return x.get(0);
 }

 @PostMapping
 @Transactional
 public Map<String, Object> create(
         @RequestBody Map<String, Object> b,
         HttpServletRequest req) {

  var u = auth.current(token(req));

  long user = ((Number) u.get("USER_ID")).longValue();

  long carId = num(b, "carId");
  long pickup = num(b, "pickupLocationId");
  long ret = num(b, "returnLocationId");

  LocalDate start = LocalDate.parse(str(b, "startDate"));
  LocalDate end = LocalDate.parse(str(b, "endDate"));

  long days = ChronoUnit.DAYS.between(start, end);

  if (days < 1 || start.isBefore(LocalDate.now())) {
   throw new ResponseStatusException(
           HttpStatus.BAD_REQUEST,
           "Choose a future pick-up date and a return date after pick-up"
   );
  }

  var car = db.queryForList(
          "select c.car_id,c.daily_rate,c.deposit_amount,c.status,c.location_id " +
                  "from cars c where c.car_id=? and c.is_active=1 for update",
          carId
  );

  if (car.isEmpty()) {
   throw new ResponseStatusException(
           HttpStatus.NOT_FOUND,
           "Vehicle not found"
   );
  }

  var c = car.get(0);

  if (!"AVAILABLE".equals(c.get("STATUS").toString())) {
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
          pickup
  );

  db.queryForObject(
          "select location_id from locations where location_id=? and is_active=1",
          Long.class,
          ret
  );

  Long insuranceId = b.get("insuranceId") == null
          ? null
          : Long.valueOf(b.get("insuranceId").toString());

  String insuranceName = null;
  BigDecimal insuranceRate = BigDecimal.ZERO;

  if (insuranceId != null) {
   var ins = db.queryForMap(
           "select insurance_name,daily_rate " +
                   "from insurance where insurance_id=? and is_active=1",
           insuranceId
   );

   insuranceName = ins.get("INSURANCE_NAME").toString();
   insuranceRate = (BigDecimal) ins.get("DAILY_RATE");
  }

  BigDecimal rate = (BigDecimal) c.get("DAILY_RATE");
  BigDecimal deposit = (BigDecimal) c.get("DEPOSIT_AMOUNT");

  BigDecimal hire = rate.multiply(BigDecimal.valueOf(days));
  BigDecimal cover = insuranceRate.multiply(BigDecimal.valueOf(days));
  BigDecimal total = hire.add(cover);

  String ref = "RG-" +
          UUID.randomUUID().toString()
                  .replace("-", "")
                  .substring(0, 12)
                  .toUpperCase();

  String key = UUID.randomUUID().toString().replace("-", "");

  // Final copy because insuranceName is assigned conditionally above.
  final String insuranceNameForInsert = insuranceName;
        final BigDecimal insuranceRateForInsert = insuranceRate;

  // Insert reservation with explicit SQL types for nullable values.
  db.update(
          "insert into reservations(" +
                  "booking_reference,request_key,customer_id,car_id,insurance_id," +
                  "pickup_location_id,return_location_id,start_date,end_date," +
                  "number_of_days,daily_rate,insurance_name,insurance_daily_rate," +
                  "hire_total,insurance_total,total_price,deposit_amount," +
                  "currency,status,customer_notes) " +
                  "values(?,?,?,?,?,?,?,to_date(?,'YYYY-MM-DD')," +
                  "to_date(?,'YYYY-MM-DD'),?,?,?,?,?,?,?,?, 'EUR','CONFIRMED',?)",

          ps -> {
           ps.setString(1, ref);
           ps.setString(2, key);
           ps.setLong(3, user);
           ps.setLong(4, carId);

           if (insuranceId == null) {
            ps.setNull(5, Types.NUMERIC);
           } else {
            ps.setLong(5, insuranceId);
           }

           ps.setLong(6, pickup);
           ps.setLong(7, ret);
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

           Object notes = b.get("notes");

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
          ref
  );

  // Prepare the information needed for the confirmation email.
  Map<String, Object> emailDetails = new HashMap<>(result);
  emailDetails.put("days", days);

  String customerEmail = String.valueOf(u.get("EMAIL"));
  String customerName = String.valueOf(u.get("FIRST_NAME"));

  // The email has not been sent yet.
  result.put("emailSent", false);

  // Send the email only after the database transaction commits.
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
                     ref
             );

            } catch (Exception e) {

             result.put("emailSent", false);

             log.error(
                     "Reservation {} was created, but confirmation email could not be sent",
                     ref,
                     e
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
         @RequestBody(required = false) Map<String, Object> b,
         HttpServletRequest req) {

  var u = auth.current(token(req));

  long uid = ((Number) u.get("USER_ID")).longValue();

  String reason = b == null || b.get("reason") == null
          ? "Cancelled by customer"
          : b.get("reason").toString();

  int n = db.update(
          "update reservations set status='CANCELLED'," +
                  "cancelled_at=systimestamp,cancelled_by=?," +
                  "cancellation_reason=?,updated_at=systimestamp " +
                  "where reservation_id=? and customer_id=? " +
                  "and status='CONFIRMED' and start_date>trunc(sysdate)",
          uid,
          reason,
          id,
          uid
  );

  if (n == 0) {
   throw new ResponseStatusException(
           HttpStatus.CONFLICT,
           "Reservation cannot be cancelled"
   );
  }

  return Map.of("message", "Reservation cancelled");
 }

 private long num(Map<String, Object> b, String k) {
  return Long.parseLong(str(b, k));
 }

 private String str(Map<String, Object> b, String k) {

  Object v = b.get(k);

  if (v == null || v.toString().isBlank()) {
   throw new ResponseStatusException(
           HttpStatus.BAD_REQUEST,
           k + " is required"
   );
  }

  return v.toString();
 }
}

