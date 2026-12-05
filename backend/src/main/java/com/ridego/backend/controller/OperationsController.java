package com.ridego.backend.controller;

import com.ridego.backend.service.AuthService;
import com.ridego.backend.service.EmailService;
import jakarta.servlet.http.HttpServletRequest;

import java.math.BigDecimal;
import java.util.*;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin")
public class OperationsController {

 private final JdbcTemplate db;
 private final AuthService auth;
 private final EmailService emailService;

 public OperationsController(JdbcTemplate db, AuthService auth, EmailService emailService) {
  this.db = db;
  this.auth = auth;
  this.emailService = emailService;
 }

 private Map<String, Object> admin(HttpServletRequest request) {
  return auth.requireRole(bearer(request), "ADMIN");
 }

 @GetMapping("/dashboard")
 public Map<String, Object> dashboard(HttpServletRequest request) {
  admin(request);

  return Map.of(
          "customers",
          count("select count(*) from users where role='CUSTOMER'"),
          "cars",
          count("select count(*) from cars where is_active=1"),
          "availableCars",
          count("select count(*) from cars where is_active=1 and status='AVAILABLE'"),
          "reservations",
          count("select count(*) from reservations"),
          "activeRentals",
          count("select count(*) from rentals where status='ACTIVE'"),
          "openMessages",
          count("select count(*) from contact_messages where status<>'RESOLVED'")
  );
 }

 @GetMapping("/cars")
 public List<Map<String, Object>> cars(HttpServletRequest request) {
  admin(request);

  return db.queryForList(
          "select c.car_id as id,c.registration_number as registration," +
                  "c.slug,c.brand,c.model," +
                  "cc.category_name as category," +
                  "c.production_year as productionYear,c.color," +
                  "c.daily_rate as dailyRate,c.deposit_amount as deposit," +
                  "c.seats,c.transmission,c.fuel_type as fuel," +
                  "c.mileage,c.fuel_level as fuelLevel," +
                  "c.image_url as image,c.status," +
                  "c.is_active as active," +
                  "case when c.is_active=1 then 'ACTIVE' else 'INACTIVE' end as activityStatus " +
                  "from cars c " +
                  "left join car_categories cc on cc.category_id=c.category_id " +
                  "order by c.car_id"
  );
 }
 @GetMapping("/reservations")
 public List<Map<String, Object>> reservations(HttpServletRequest request) {
  admin(request);

  return db.queryForList(
          "select r.reservation_id as id,r.booking_reference as bookingReference," +
                  "r.status,r.start_date as startDate,r.end_date as endDate," +
                  "r.total_price as totalPrice,c.registration_number as registration," +
                  "c.mileage,c.fuel_level as fuelLevel," +
                  "u.first_name||' '||u.last_name as customer," +
                  "c.brand||' '||c.model as car " +
                  "from reservations r " +
                  "join users u on u.user_id=r.customer_id " +
                  "join cars c on c.car_id=r.car_id " +
                  "order by r.created_at desc"
  );
 }

 @GetMapping("/users")
 public List<Map<String, Object>> users(HttpServletRequest request) {
  admin(request);

  return db.queryForList(
          "select user_id as id,first_name as firstName,last_name as lastName," +
                  "email,phone,role,is_active as active,created_at as createdAt " +
                  "from users order by created_at desc"
  );
 }

 @PatchMapping("/users/{id}/role")
 public Map<String, Object> role(
         @PathVariable long id,
         @RequestBody Map<String, Object> body,
         HttpServletRequest request) {

  admin(request);

  String role = Objects.toString(body.get("role"), "").toUpperCase();

  if (!List.of("ADMIN", "CUSTOMER", "INSPECTOR", "MECHANIC").contains(role)) {
   throw new ResponseStatusException(
           HttpStatus.BAD_REQUEST,
           "Invalid role"
   );
  }

  db.update(
          "update users set role=?,updated_at=systimestamp where user_id=?",
          role,
          id
  );

  return Map.of("message", "User role updated");
 }

 @PostMapping("/cars")
 public Map<String, Object> addCar(
         @RequestBody Map<String, Object> body,
         HttpServletRequest request) {

  admin(request);

  db.update(
          "insert into cars(" +
                  "category_id,location_id,registration_number,slug,brand,model," +
                  "production_year,color,description,image_url,seats,transmission," +
                  "fuel_type,mileage,fuel_level,daily_rate,deposit_amount,status,is_active) " +
                  "values(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'AVAILABLE',1)",
          n(body, "categoryId"),
          n(body, "locationId"),
          s(body, "registrationNumber"),
          s(body, "slug"),
          s(body, "brand"),
          s(body, "model"),
          n(body, "productionYear"),
          body.get("color"),
          body.get("description"),
          body.get("imageUrl"),
          n(body, "seats"),
          s(body, "transmission").toUpperCase(),
          s(body, "fuelType").toUpperCase(),
          body.getOrDefault("mileage", 0),
          body.getOrDefault("fuelLevel", 100),
          body.get("dailyRate"),
          body.getOrDefault("depositAmount", 200)
  );

  return Map.of(
          "message", "Car created",
          "slug", body.get("slug")
  );
 }

 @PutMapping("/cars/{id}")
 public Map<String, Object> updateCar(
         @PathVariable long id,
         @RequestBody Map<String, Object> body,
         HttpServletRequest request) {

  admin(request);

  int changed = db.update(
          "update cars set category_id=?,location_id=?,brand=?,model=?," +
                  "production_year=?,color=?,description=?,image_url=?,seats=?," +
                  "transmission=?,fuel_type=?,daily_rate=?,deposit_amount=?," +
                  "updated_at=systimestamp where car_id=?",
          n(body, "categoryId"),
          n(body, "locationId"),
          s(body, "brand"),
          s(body, "model"),
          n(body, "productionYear"),
          body.get("color"),
          body.get("description"),
          body.get("imageUrl"),
          n(body, "seats"),
          s(body, "transmission").toUpperCase(),
          s(body, "fuelType").toUpperCase(),
          body.get("dailyRate"),
          body.get("depositAmount"),
          id
  );

  if (changed == 0) {
   throw new ResponseStatusException(
           HttpStatus.NOT_FOUND,
           "Car not found"
   );
  }

  return Map.of("message", "Car updated");
 }

 @DeleteMapping("/cars/{id}")
 public Map<String, Object> deactivateCar(
         @PathVariable long id,
         HttpServletRequest request) {

  admin(request);

  db.update(
          "update cars set is_active=0,updated_at=systimestamp where car_id=?",
          id
  );

  return Map.of("message", "Car deactivated");
 }

 @PostMapping("/rentals/{reservationId}/checkout")
 @Transactional
 public Map<String, Object> checkout(
         @PathVariable long reservationId,
         @RequestBody Map<String, Object> body,
         HttpServletRequest request) {

  var staff = admin(request).get("USER_ID");

  var found = db.queryForList(
          "select car_id from reservations where reservation_id=?",
          reservationId
  );

  if (found.isEmpty()) {
   throw new ResponseStatusException(
           HttpStatus.NOT_FOUND,
           "Booking not found"
   );
  }

  long carId = ((Number) found.get(0).get("CAR_ID")).longValue();

  var car = db.queryForMap(
          "select mileage,status,is_active from cars where car_id=? for update",
          carId
  );

  var booking = db.queryForMap(
          "select status,case when start_date<=trunc(sysdate) " +
                  "and end_date>trunc(sysdate) then 1 else 0 end as pickup_allowed " +
                  "from reservations where reservation_id=? for update",
          reservationId
  );

  if (!"CONFIRMED".equals(booking.get("STATUS"))) {
   throw new ResponseStatusException(
           HttpStatus.CONFLICT,
           "Booking is no longer confirmed"
   );
  }

  if (((Number) booking.get("PICKUP_ALLOWED")).intValue() != 1) {
   throw new ResponseStatusException(
           HttpStatus.CONFLICT,
           "Handover is allowed from the pickup date until before the return date"
   );
  }

  if (!"AVAILABLE".equals(car.get("STATUS")) ||
          ((Number) car.get("IS_ACTIVE")).intValue() != 1) {

   throw new ResponseStatusException(
           HttpStatus.CONFLICT,
           "This car is not available for handover"
   );
  }

  int active = db.queryForObject(
          "select count(*) from rentals rr " +
                  "join reservations rs on rs.reservation_id=rr.reservation_id " +
                  "where rs.car_id=? and rr.status='ACTIVE'",
          Integer.class,
          carId
  );

  int maintenance = db.queryForObject(
          "select count(*) from maintenance m where m.car_id=? " +
                  "and (m.status='IN_PROGRESS' or (m.status='SCHEDULED' " +
                  "and m.scheduled_start<" +
                  "(select end_date from reservations where reservation_id=?) " +
                  "and m.scheduled_end>=trunc(sysdate)))",
          Integer.class,
          carId,
          reservationId
  );

  if (active > 0 || maintenance > 0 || majorDamage(carId) > 0) {
   throw new ResponseStatusException(
           HttpStatus.CONFLICT,
           "An active rental, maintenance or major damage blocks handover"
   );
  }

  long mileage = reading(body, "mileage").longValueExact();
  BigDecimal fuel = reading(body, "fuelLevel");

  if (mileage < ((Number) car.get("MILEAGE")).longValue()) {
   throw new ResponseStatusException(
           HttpStatus.BAD_REQUEST,
           "Mileage cannot go backwards"
   );
  }

  String notes = rentalNotes(body);

  db.update(
          "insert into rentals(reservation_id,checked_out_by,checkout_mileage," +
                  "checkout_fuel_level,status,notes) values(?,?,?,?,'ACTIVE',?)",
          reservationId,
          staff,
          mileage,
          fuel,
          notes
  );

  long rentalId = db.queryForObject(
          "select rental_id from rentals where reservation_id=?",
          Long.class,
          reservationId
  );

  db.update(
          "update reservations set status='IN_PROGRESS',updated_at=systimestamp " +
                  "where reservation_id=?",
          reservationId
  );

  db.update(
          "update cars set status='RENTED',mileage=?,fuel_level=?," +
                  "updated_at=systimestamp where car_id=?",
          mileage,
          fuel,
          carId
  );

  db.update(
          "insert into mileage_records(" +
                  "car_id,recorded_by,rental_id,mileage,source,notes) " +
                  "values(?,?,?,?,'CHECK_OUT',?)",
          carId,
          staff,
          rentalId,
          mileage,
          notes
  );

  return Map.of(
          "message", "Car handed over",
          "rentalId", rentalId
  );
 }

 @PostMapping("/rentals/{rentalId}/return")
 @Transactional
 public Map<String, Object> checkin(
         @PathVariable long rentalId,
         @RequestBody Map<String, Object> body,
         HttpServletRequest request) {

  var staff = admin(request).get("USER_ID");

  var found = db.queryForList(
          "select rs.car_id from rentals rr " +
                  "join reservations rs on rs.reservation_id=rr.reservation_id " +
                  "where rr.rental_id=?",
          rentalId
  );

  if (found.isEmpty()) {
   throw new ResponseStatusException(
           HttpStatus.NOT_FOUND,
           "Rental not found"
   );
  }

  long carId = ((Number) found.get(0).get("CAR_ID")).longValue();

  var car = db.queryForMap(
          "select mileage,status from cars where car_id=? for update",
          carId
  );

  var rental = db.queryForMap(
          "select reservation_id,status,checkout_mileage " +
                  "from rentals where rental_id=? for update",
          rentalId
  );

  if (!"ACTIVE".equals(rental.get("STATUS"))) {
   throw new ResponseStatusException(
           HttpStatus.CONFLICT,
           "This rental has already been returned"
   );
  }

  long mileage = reading(body, "mileage").longValueExact();
  BigDecimal fuel = reading(body, "fuelLevel");

  long minimum = Math.max(
          ((Number) car.get("MILEAGE")).longValue(),
          ((Number) rental.get("CHECKOUT_MILEAGE")).longValue()
  );

  if (mileage < minimum) {
   throw new ResponseStatusException(
           HttpStatus.BAD_REQUEST,
           "Return mileage must be at least " + minimum
   );
  }

  String notes = rentalNotes(body);

  String nextStatus = Objects.toString(
          car.get("STATUS"),
          "OUT_OF_SERVICE"
  );

  int maintenance = db.queryForObject(
          "select count(*) from maintenance where car_id=? " +
                  "and (status='IN_PROGRESS' or (status='SCHEDULED' " +
                  "and scheduled_start<=trunc(sysdate) " +
                  "and scheduled_end>=trunc(sysdate)))",
          Integer.class,
          carId
  );

  if (majorDamage(carId) > 0 || "OUT_OF_SERVICE".equals(nextStatus)) {
   nextStatus = "OUT_OF_SERVICE";
  } else if (maintenance > 0 || "MAINTENANCE".equals(nextStatus)) {
   nextStatus = "MAINTENANCE";
  } else {
   nextStatus = "AVAILABLE";
  }

  db.update(
          "update rentals set checked_in_by=?,returned_at=systimestamp," +
                  "return_mileage=?,return_fuel_level=?,status='COMPLETED'," +
                  "notes=coalesce(?,notes) where rental_id=?",
          staff,
          mileage,
          fuel,
          notes,
          rentalId
  );

  db.update(
          "update reservations set status='COMPLETED',updated_at=systimestamp " +
                  "where reservation_id=?",
          rental.get("RESERVATION_ID")
  );

  db.update(
          "update cars set status=?,mileage=?,fuel_level=?," +
                  "location_id=(select return_location_id from reservations " +
                  "where reservation_id=?),updated_at=systimestamp where car_id=?",
          nextStatus,
          mileage,
          fuel,
          rental.get("RESERVATION_ID"),
          carId
  );

  db.update(
          "insert into mileage_records(" +
                  "car_id,recorded_by,rental_id,mileage,source,notes) " +
                  "values(?,?,?,?,'CHECK_IN',?)",
          carId,
          staff,
          rentalId,
          mileage,
          notes
  );

  return Map.of(
          "message", "Return recorded",
          "vehicleStatus", nextStatus
  );
 }

 @GetMapping("/rentals")
 public List<Map<String, Object>> rentals(HttpServletRequest request) {
  admin(request);

  return db.queryForList(
          "select rr.rental_id as id,rr.status," +
                  "to_char(rr.checkout_at,'YYYY-MM-DD\"T\"HH24:MI:SSTZH:TZM') as checkoutAt," +
                  "to_char(rr.returned_at,'YYYY-MM-DD\"T\"HH24:MI:SSTZH:TZM') as returnedAt," +
                  "rr.checkout_mileage as checkoutMileage,c.mileage," +
                  "c.fuel_level as fuelLevel,c.registration_number as registration," +
                  "rs.end_date as dueDate,rs.booking_reference as bookingReference," +
                  "c.brand||' '||c.model as car," +
                  "u.first_name||' '||u.last_name as customer " +
                  "from rentals rr " +
                  "join reservations rs on rs.reservation_id=rr.reservation_id " +
                  "join cars c on c.car_id=rs.car_id " +
                  "join users u on u.user_id=rs.customer_id " +
                  "order by rr.checkout_at desc"
  );
 }

 @PostMapping("/maintenance")
 public Map<String, Object> maintenance(
         @RequestBody Map<String, Object> body,
         HttpServletRequest request) {

  var user = admin(request);
  long staff = ((Number) user.get("USER_ID")).longValue();

  db.update(
          "insert into maintenance(" +
                  "car_id,mechanic_id,created_by,maintenance_type,description," +
                  "scheduled_start,scheduled_end,cost,status) " +
                  "values(?,?,?,?,?,to_date(?,'YYYY-MM-DD')," +
                  "to_date(?,'YYYY-MM-DD'),?,'SCHEDULED')",
          n(body, "carId"),
          body.get("mechanicId"),
          staff,
          s(body, "maintenanceType"),
          body.get("description"),
          s(body, "scheduledStart"),
          s(body, "scheduledEnd"),
          body.getOrDefault("cost", 0)
  );

  return Map.of("message", "Maintenance scheduled");
 }

 @PatchMapping("/maintenance/{id}/status")
 public Map<String, Object> maintenanceStatus(
         @PathVariable long id,
         @RequestBody Map<String, Object> body,
         HttpServletRequest request) {

  admin(request);

  String status = s(body, "status").toUpperCase();

  if (!List.of(
          "SCHEDULED", "IN_PROGRESS", "COMPLETED", "CANCELLED"
  ).contains(status)) {
   throw new ResponseStatusException(
           HttpStatus.BAD_REQUEST,
           "Invalid maintenance status"
   );
  }

  var rows = db.queryForList(
          "select car_id from maintenance where maintenance_id=?",
          id
  );

  if (rows.isEmpty()) {
   throw new ResponseStatusException(
           HttpStatus.NOT_FOUND,
           "Maintenance record not found"
   );
  }

  long carId = ((Number) rows.get(0).get("CAR_ID")).longValue();

  db.update(
          "update maintenance set status=?," +
                  "started_at=case when ?='IN_PROGRESS' then systimestamp " +
                  "else started_at end," +
                  "completed_at=case when ?='COMPLETED' then systimestamp " +
                  "else completed_at end,completion_notes=? where maintenance_id=?",
          status,
          status,
          status,
          body.get("completionNotes"),
          id
  );

  if (status.equals("IN_PROGRESS")) {
   db.update(
           "update cars set status='MAINTENANCE',updated_at=systimestamp " +
                   "where car_id=? and status<>'RENTED'",
           carId
   );
  }

  if (status.equals("COMPLETED") || status.equals("CANCELLED")) {
   int remaining = db.queryForObject(
           "select count(*) from maintenance where car_id=? " +
                   "and maintenance_id<>? and status in ('IN_PROGRESS')",
           Integer.class,
           carId,
           id
   );

   if (remaining == 0) {
    db.update(
            "update cars set status='AVAILABLE',updated_at=systimestamp " +
                    "where car_id=? and status='MAINTENANCE'",
            carId
    );
   }
  }

  return Map.of("message", "Maintenance status updated");
 }

 @PostMapping("/payments/record")
 public Map<String, Object> payment(
         @RequestBody Map<String, Object> body,
         HttpServletRequest request) {

  var user = admin(request);
  long staff = ((Number) user.get("USER_ID")).longValue();

  String purpose = s(body, "paymentPurpose").toUpperCase();
  String method = s(body, "paymentMethod").toUpperCase();
  String key = UUID.randomUUID().toString().replace("-", "");

  db.update(
          "insert into payments(" +
                  "reservation_id,recorded_by,request_key,payment_purpose," +
                  "payment_method,amount,currency,status,provider_name," +
                  "transaction_reference,paid_at) " +
                  "values(?,?,?,?,?,?,'EUR','PAID',?,?,systimestamp)",
          n(body, "reservationId"),
          staff,
          key,
          purpose,
          method,
          body.get("amount"),
          "MANUAL",
          body.get("transactionReference")
  );

  return Map.of(
          "message", "Payment record created",
          "requestKey", key
  );
 }

 @PostMapping("/refunds")
 @Transactional
 public Map<String, Object> refund(
         @RequestBody Map<String, Object> body,
         HttpServletRequest request) {

  var user = admin(request);
  long paymentId = n(body, "paymentId");

  db.queryForMap(
          "select payment_id from payments " +
                  "where payment_id=? and status='PAID' for update",
          paymentId
  );

  BigDecimal amount = new BigDecimal(s(body, "amount"));

  BigDecimal paid = db.queryForObject(
          "select amount from payments where payment_id=?",
          BigDecimal.class,
          paymentId
  );

  BigDecimal already = db.queryForObject(
          "select nvl(sum(amount),0) from refunds where payment_id=? " +
                  "and status in ('PENDING','COMPLETED')",
          BigDecimal.class,
          paymentId
  );

  if (amount.signum() <= 0 ||
          already.add(amount).compareTo(paid) > 0) {

   throw new ResponseStatusException(
           HttpStatus.CONFLICT,
           "Refund amount exceeds the remaining paid amount"
   );
  }

  String key = UUID.randomUUID().toString().replace("-", "");

  db.update(
          "insert into refunds(" +
                  "payment_id,processed_by,request_key,amount,reason,status) " +
                  "values(?,?,?,?,?,'PENDING')",
          paymentId,
          user.get("USER_ID"),
          key,
          amount,
          s(body, "reason")
  );

  return Map.of(
          "message", "Refund request recorded as pending",
          "requestKey", key
  );
 }

 @PatchMapping("/refunds/{id}")
 public Map<String, Object> refundStatus(
         @PathVariable long id,
         @RequestBody Map<String, Object> body,
         HttpServletRequest request) {

  admin(request);

  String status = s(body, "status").toUpperCase();

  if (!List.of("COMPLETED", "FAILED", "CANCELLED").contains(status)) {
   throw new ResponseStatusException(
           HttpStatus.BAD_REQUEST,
           "Invalid refund status"
   );
  }

  db.update(
          "update refunds set status=?," +
                  "completed_at=case when ?='COMPLETED' then systimestamp " +
                  "else null end,transaction_reference=? " +
                  "where refund_id=? and status='PENDING'",
          status,
          status,
          body.get("transactionReference"),
          id
  );

  return Map.of(
          "message", "Refund status updated",
          "status", status
  );
 }

 @PostMapping("/categories")
 public Map<String, Object> addCategory(
         @RequestBody Map<String, Object> body,
         HttpServletRequest request) {

  admin(request);

  db.update(
          "insert into car_categories(" +
                  "category_name,description,default_daily_rate,is_active) " +
                  "values(?,?,?,1)",
          s(body, "name"),
          body.get("description"),
          body.get("defaultDailyRate")
  );

  return Map.of("message", "Category created");
 }

 @PostMapping("/locations")
 public Map<String, Object> addLocation(
         @RequestBody Map<String, Object> body,
         HttpServletRequest request) {

  admin(request);

  db.update(
          "insert into locations(" +
                  "location_name,address,city,country_code,phone,opening_hours,is_active) " +
                  "values(?,?,?,?,?,?,1)",
          s(body, "name"),
          s(body, "address"),
          s(body, "city"),
          body.getOrDefault("countryCode", "HU"),
          body.get("phone"),
          body.get("openingHours")
  );

  return Map.of("message", "Location created");
 }

 @PostMapping("/insurance")
 public Map<String, Object> addInsurance(
         @RequestBody Map<String, Object> body,
         HttpServletRequest request) {

  admin(request);

  db.update(
          "insert into insurance(" +
                  "insurance_name,description,daily_rate,is_active) values(?,?,?,1)",
          s(body, "name"),
          body.get("description"),
          body.get("dailyRate")
  );

  return Map.of("message", "Insurance plan created");
 }

 @GetMapping("/messages")
 public List<Map<String, Object>> messages(HttpServletRequest request) {
  admin(request);

  return db.queryForList(
          "select message_id as id,full_name as fullName,email,subject," +
                  "message_body as message,status,created_at as createdAt " +
                  "from contact_messages order by created_at desc"
  );
 }

 @PatchMapping("/messages/{id}")
 public Map<String, Object> messageStatus(
         @PathVariable long id,
         @RequestBody Map<String, Object> body,
         HttpServletRequest request) {

  var user = admin(request);
  String status = s(body, "status").toUpperCase();

  if (!List.of("NEW", "IN_PROGRESS", "RESOLVED").contains(status)) {
   throw new ResponseStatusException(
           HttpStatus.BAD_REQUEST,
           "Invalid message status"
   );
  }

  db.update(
          "update contact_messages set status=?,assigned_to=?," +
                  "resolved_at=case when ?='RESOLVED' then systimestamp " +
                  "else null end,resolution_notes=? where message_id=?",
          status,
          user.get("USER_ID"),
          status,
          body.get("resolutionNotes"),
          id
  );

  return Map.of("message", "Contact message updated");
 }


 @PostMapping("/messages/{id}/reply")
 public Map<String, Object> replyToCustomer(
         @PathVariable long id,
         @RequestBody Map<String, Object> body,
         HttpServletRequest request) {

  admin(request);

  Object replyValue = body.get("replyMessage");
  String replyMessage = replyValue == null ? "" : replyValue.toString().trim();

  if (replyMessage.isBlank()) {
   throw new ResponseStatusException(
           HttpStatus.BAD_REQUEST,
           "Reply message cannot be empty"
   );
  }

  Map<String, Object> customerMessage;

  try {
   customerMessage = db.queryForMap(
           "select full_name as fullName,email,subject " +
           "from contact_messages where message_id=?",
           id
   );
  } catch (org.springframework.dao.EmptyResultDataAccessException ex) {
   throw new ResponseStatusException(
           HttpStatus.NOT_FOUND,
           "Customer message not found"
   );
  }

  String customerName = String.valueOf(customerMessage.get("FULLNAME"));
  String customerEmail = String.valueOf(customerMessage.get("EMAIL"));
  String originalSubject = String.valueOf(customerMessage.get("SUBJECT"));

  emailService.sendCustomerReply(
          customerEmail,
          customerName,
          originalSubject,
          replyMessage
  );

  return Map.of("message", "Reply email sent successfully");
 }
 @PostMapping("/inspections")
 public Map<String, Object> inspection(
         @RequestBody Map<String, Object> body,
         HttpServletRequest request) {

  var user = auth.requireRole(
          bearer(request),
          "ADMIN",
          "INSPECTOR"
  );

  db.update(
          "insert into inspections(" +
                  "rental_id,inspector_id,inspection_type,mileage,fuel_level," +
                  "exterior_condition,interior_condition,notes) " +
                  "values(?,?,?,?,?,?,?,?)",
          n(body, "rentalId"),
          user.get("USER_ID"),
          s(body, "inspectionType").toUpperCase(),
          n(body, "mileage"),
          body.get("fuelLevel"),
          s(body, "exteriorCondition"),
          s(body, "interiorCondition"),
          body.get("notes")
  );

  return Map.of("message", "Inspection saved");
 }

 @PostMapping("/damages")
 public Map<String, Object> damage(
         @RequestBody Map<String, Object> body,
         HttpServletRequest request) {

  admin(request);

  db.update(
          "insert into damages(" +
                  "inspection_id,damage_type,description,severity,photo_url," +
                  "estimated_repair_cost,status) values(?,?,?,?,?,?,'OPEN')",
          n(body, "inspectionId"),
          s(body, "damageType"),
          s(body, "description"),
          s(body, "severity").toUpperCase(),
          body.get("photoUrl"),
          body.getOrDefault("estimatedRepairCost", 0)
  );

  return Map.of("message", "Damage record created");
 }

 @PostMapping("/charges")
 public Map<String, Object> charge(
         @RequestBody Map<String, Object> body,
         HttpServletRequest request) {

  var user = admin(request);

  db.update(
          "insert into rental_charges(" +
                  "rental_id,damage_id,created_by,charge_type,description,amount,status) " +
                  "values(?,?,?,?,?,?,'ACTIVE')",
          n(body, "rentalId"),
          body.get("damageId"),
          user.get("USER_ID"),
          s(body, "chargeType").toUpperCase(),
          s(body, "description"),
          body.get("amount")
  );

  return Map.of("message", "Additional charge created");
 }

 @PostMapping("/mileage")
 public Map<String, Object> mileage(
         @RequestBody Map<String, Object> body,
         HttpServletRequest request) {

  var user = admin(request);
  long car = n(body, "carId");
  long value = n(body, "mileage");

  db.update(
          "insert into mileage_records(" +
                  "car_id,recorded_by,mileage,source,notes) " +
                  "values(?,?,?,'MANUAL',?)",
          car,
          user.get("USER_ID"),
          value,
          body.get("notes")
  );

  db.update(
          "update cars set mileage=?,updated_at=systimestamp " +
                  "where car_id=? and mileage<=?",
          value,
          car,
          value
  );

  return Map.of("message", "Mileage record saved");
 }

 private int majorDamage(long carId) {
  return db.queryForObject(
          "select count(*) from damages d " +
                  "join inspections i on i.inspection_id=d.inspection_id " +
                  "join rentals rr on rr.rental_id=i.rental_id " +
                  "join reservations rs on rs.reservation_id=rr.reservation_id " +
                  "where rs.car_id=? and d.severity='MAJOR' and d.status<>'RESOLVED'",
          Integer.class,
          carId
  );
 }

 private BigDecimal reading(Map<String, Object> body, String field) {
  try {
   BigDecimal value = new BigDecimal(
           Objects.toString(body.get(field), "")
   );

   boolean mileage = field.equals("mileage");

   if (value.signum() < 0 ||
           value.compareTo(
                   new BigDecimal(mileage ? "9999999999" : "100")
           ) > 0 ||
           value.stripTrailingZeros().scale() > (mileage ? 0 : 2)) {

    throw new NumberFormatException();
   }

   return value;
  } catch (NumberFormatException exception) {
   throw new ResponseStatusException(
           HttpStatus.BAD_REQUEST,
           field.equals("mileage")
                   ? "Mileage must be a non-negative whole number (up to 10 digits)"
                   : "Fuel level must be between 0 and 100, with at most two decimal places"
   );
  }
 }

 private String rentalNotes(Map<String, Object> body) {
  String notes = Objects.toString(body.get("notes"), "").trim();

  if (notes.length() > 2000) {
   throw new ResponseStatusException(
           HttpStatus.BAD_REQUEST,
           "Notes must be 2000 characters or fewer"
   );
  }

  return notes;
 }

 private String bearer(HttpServletRequest request) {
  String header = request.getHeader("Authorization");

  return header != null && header.startsWith("Bearer ")
          ? header.substring(7)
          : null;
 }

 private int count(String query) {
  return db.queryForObject(query, Integer.class);
 }

 private long n(Map<String, Object> body, String key) {
  return Long.parseLong(s(body, key));
 }

 private String s(Map<String, Object> body, String key) {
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
