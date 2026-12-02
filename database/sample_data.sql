WHENEVER OSERROR EXIT FAILURE
WHENEVER SQLERROR EXIT FAILURE ROLLBACK
SET DEFINE OFF
SET SQLBLANKLINES ON
SET SERVEROUTPUT ON
SET LINESIZE 160
SET PAGESIZE 100

-- RIDEGO SAMPLE DATA
-- All people, payments and refunds are fictional.
-- Run once after schema.sql, in an empty application schema.
-- Demo account password: RideGoDemo!2026
-- Fixed reference date: 2 December 2026.

DECLARE
d DATE := DATE '2026-12-02';
  t TIMESTAMP WITH TIME ZONE;

  TYPE ids IS TABLE OF NUMBER INDEX BY PLS_INTEGER;

  u ids;
  loc ids;
  cat ids;
  ins ids;
  car ids;
  booking ids;
  rental ids;
  incoming ids;
  damage ids;
  rentpay ids;
  depositpay ids;
  car_for ids;
  starts ids;
  ends ids;
  totals ids;

  n NUMBER;
  temp_id NUMBER;
  extra_id NUMBER;
  payment_seq NUMBER := 0;
  refund_seq NUMBER := 0;

  pw VARCHAR2(60) :=
    '$2b$12$2ZAvLDp8hLedAAcGkeaQ9O96rTiJQ00iemQ7LIJEpoG9VLWYicABG';

  PROCEDURE person(
    k NUMBER,
    firstn VARCHAR2,
    email_addr VARCHAR2,
    user_role VARCHAR2,
    active_flag NUMBER DEFAULT 1
  ) IS
BEGIN
INSERT INTO users(
    first_name, last_name, email, password_hash,
    role, is_active, created_at, updated_at
)
VALUES(
          firstn, 'Demo', email_addr, pw,
          user_role, active_flag, t-INTERVAL '60' DAY, t
      )
    RETURNING user_id INTO u(k);
END;

  PROCEDURE branch(
    k NUMBER,
    label VARCHAR2,
    city_name VARCHAR2
  ) IS
BEGIN
INSERT INTO locations(
    location_name, address, city, country_code, opening_hours
)
VALUES(
          label,
          'DEMO ADDRESS - not a real rental office',
          city_name,
          'HU',
          'Mon-Sun 08:00-20:00'
      )
    RETURNING location_id INTO loc(k);
END;

  PROCEDURE category(
    k NUMBER,
    label VARCHAR2,
    rate NUMBER
  ) IS
BEGIN
INSERT INTO car_categories(
    category_name, description, default_daily_rate
)
VALUES(label, 'Demo '||label||' vehicles', rate)
    RETURNING category_id INTO cat(k);
END;

  PROCEDURE cover(
    k NUMBER,
    label VARCHAR2,
    rate NUMBER
  ) IS
BEGIN
INSERT INTO insurance(
    insurance_name, description, daily_rate
)
VALUES(
          label,
          'Fictional demo coverage; not an actual insurance policy.',
          rate
      )
    RETURNING insurance_id INTO ins(k);
END;

  PROCEDURE vehicle(
    k NUMBER,
    category_key NUMBER,
    branch_key NUMBER,
    slug_text VARCHAR2,
    brand_text VARCHAR2,
    model_text VARCHAR2,
    seats_num NUMBER,
    fuel_text VARCHAR2,
    rate NUMBER,
    image_slug VARCHAR2,
    state_text VARCHAR2 DEFAULT 'AVAILABLE',
    active_flag NUMBER DEFAULT 1
  ) IS
BEGIN
INSERT INTO cars(
    category_id, location_id, registration_number,
    slug, brand, model, production_year, color,
    description, image_url, seats, transmission,
    fuel_type, mileage, fuel_level, daily_rate,
    deposit_amount, status, is_active, created_at, updated_at
)
VALUES(
          cat(category_key),
          loc(branch_key),
          'DEMO-'||TO_CHAR(k,'FM000'),
          slug_text,
          brand_text,
          model_text,
          2024,
          'Silver',
          'Fictional demonstration fleet vehicle',
          '/images/'||image_slug||'.png',
          seats_num,
          'AUTOMATIC',
          fuel_text,
          10000+k*1000,
          100,
          rate,
          200,
          state_text,
          active_flag,
          t-INTERVAL '60' DAY,
          t
      )
    RETURNING car_id INTO car(k);
END;

  PROCEDURE reserve(
    k NUMBER,
    customer_key NUMBER,
    car_key NUMBER,
    insurance_key NUMBER,
    start_offset NUMBER,
    end_offset NUMBER,
    state_text VARCHAR2
  ) IS
    v cars%ROWTYPE;
    insurance_id_value NUMBER;
    insurance_label VARCHAR2(100);
    insurance_rate NUMBER := 0;
    days_num NUMBER := end_offset-start_offset;
BEGIN
SELECT *
INTO v
FROM cars
WHERE car_id=car(car_key);

IF insurance_key > 0 THEN
SELECT insurance_id, insurance_name, daily_rate
INTO insurance_id_value, insurance_label, insurance_rate
FROM insurance
WHERE insurance_id=ins(insurance_key);
END IF;

    car_for(k):=car_key;
    starts(k):=start_offset;
    ends(k):=end_offset;
    totals(k):=days_num*(v.daily_rate+insurance_rate);

INSERT INTO reservations(
    booking_reference, request_key, customer_id,
    car_id, insurance_id, pickup_location_id,
    return_location_id, start_date, end_date,
    number_of_days, daily_rate, insurance_name,
    insurance_daily_rate, hire_total, insurance_total,
    total_price, deposit_amount, status, customer_notes,
    cancelled_at, cancelled_by, cancellation_reason,
    created_at, updated_at
)
VALUES(
          'RG-DEMO-'||TO_CHAR(k,'FM000'),
          'demo-reservation-'||k,
          u(customer_key),
          v.car_id,
          insurance_id_value,
          v.location_id,
          v.location_id,
          d+start_offset,
          d+end_offset,
          days_num,
          v.daily_rate,
          insurance_label,
          insurance_rate,
          days_num*v.daily_rate,
          days_num*insurance_rate,
          totals(k),
          v.deposit_amount,
          state_text,
          'Fictional sample booking',
          CASE WHEN state_text='CANCELLED'
                   THEN t-INTERVAL '2' DAY+INTERVAL '1' HOUR END,
          CASE WHEN state_text='CANCELLED'
                   THEN u(1) END,
          CASE WHEN state_text='CANCELLED'
                   THEN 'Demo: customer changed plans; fully refunded.' END,
          t-INTERVAL '40' DAY,
          t
      )
    RETURNING reservation_id INTO booking(k);
END;

  PROCEDURE handover(
    k NUMBER,
    completed NUMBER
  ) IS
    v cars%ROWTYPE;
    out_mileage NUMBER;
    out_time TIMESTAMP WITH TIME ZONE;
    in_time TIMESTAMP WITH TIME ZONE;
BEGIN
SELECT *
INTO v
FROM cars
WHERE car_id=car(car_for(k));

out_mileage :=
      v.mileage-CASE WHEN completed=1 THEN 300 ELSE 0 END;

    out_time :=
      t+NUMTODSINTERVAL(starts(k),'DAY')+INTERVAL '10' HOUR;

    in_time :=
      t+NUMTODSINTERVAL(ends(k),'DAY')+INTERVAL '10' HOUR;

INSERT INTO rentals(
    reservation_id, checked_out_by, checked_in_by,
    checkout_at, returned_at, checkout_mileage,
    return_mileage, checkout_fuel_level,
    return_fuel_level, status, notes
)
VALUES(
          booking(k),
          u(3),
          CASE WHEN completed=1 THEN u(4) END,
          out_time,
          CASE WHEN completed=1 THEN in_time END,
          out_mileage,
          CASE WHEN completed=1 THEN v.mileage END,
          100,
          CASE WHEN completed=1 THEN 85 END,
          CASE WHEN completed=1 THEN 'COMPLETED' ELSE 'ACTIVE' END,
          'DEMO rental'
      )
    RETURNING rental_id INTO rental(k);

INSERT INTO inspections(
    rental_id, inspector_id, inspection_type,
    inspected_at, mileage, fuel_level,
    exterior_condition, interior_condition
)
VALUES(
          rental(k), u(3), 'CHECK_OUT',
          out_time, out_mileage, 100,
          'No new damage', 'Clean'
      );

INSERT INTO mileage_records(
    car_id, recorded_by, rental_id,
    mileage, source, recorded_at, notes
)
VALUES(
          v.car_id, u(3), rental(k),
          out_mileage, 'CHECK_OUT', out_time, 'DEMO checkout'
      );

IF completed=1 THEN
      INSERT INTO inspections(
        rental_id, inspector_id, inspection_type,
        inspected_at, mileage, fuel_level,
        exterior_condition, interior_condition, notes
      )
      VALUES(
        rental(k),
        u(4),
        'CHECK_IN',
        in_time,
        v.mileage,
        85,
        CASE WHEN k IN (6,7,8,9)
          THEN 'See linked damage report'
          ELSE 'No new damage'
        END,
        'Clean',
        'DEMO return inspection'
      )
      RETURNING inspection_id INTO incoming(k);

INSERT INTO mileage_records(
    car_id, recorded_by, rental_id,
    mileage, source, recorded_at, notes
)
VALUES(
          v.car_id, u(4), rental(k),
          v.mileage, 'CHECK_IN', in_time, 'DEMO return'
      );

UPDATE cars
SET fuel_level=85
WHERE car_id=v.car_id;
END IF;
END;

  PROCEDURE finding(
    k NUMBER,
    label VARCHAR2,
    severity_text VARCHAR2,
    cost_num NUMBER,
    state_text VARCHAR2,
    resolved_offset NUMBER DEFAULT NULL
  ) IS
BEGIN
INSERT INTO damages(
    inspection_id, damage_type, description,
    severity, estimated_repair_cost,
    status, resolved_at, created_at
)
VALUES(
          incoming(k),
          label,
          'DEMO: '||label,
          severity_text,
          cost_num,
          state_text,
          CASE WHEN resolved_offset IS NOT NULL
                   THEN t+NUMTODSINTERVAL(resolved_offset,'DAY') END,
          t+NUMTODSINTERVAL(ends(k),'DAY')+INTERVAL '11' HOUR
      )
    RETURNING damage_id INTO damage(k);
END;

  PROCEDURE charge(
    k NUMBER,
    damage_key NUMBER,
    kind VARCHAR2,
    amount_num NUMBER,
    label VARCHAR2,
    state_text VARCHAR2 DEFAULT 'ACTIVE'
  ) IS
    damage_value NUMBER;
BEGIN
    IF damage_key>0 THEN
      damage_value:=damage(damage_key);
END IF;

INSERT INTO rental_charges(
    rental_id, damage_id, created_by, charge_type,
    description, amount, status, void_reason, created_at
)
VALUES(
          rental(k),
          damage_value,
          u(1),
          kind,
          'DEMO: '||label,
          amount_num,
          state_text,
          CASE WHEN state_text='VOID'
                   THEN 'Demo correction: original assessment withdrawn' END,
          t+NUMTODSINTERVAL(ends(k),'DAY')+INTERVAL '12' HOUR
      );
END;

  PROCEDURE payment(
    k NUMBER,
    purpose_text VARCHAR2,
    amount_num NUMBER,
    day_offset NUMBER,
    state_text VARCHAR2,
    result_id OUT NUMBER
  ) IS
BEGIN
    payment_seq:=payment_seq+1;

INSERT INTO payments(
    reservation_id, recorded_by, request_key,
    payment_purpose, payment_method, amount,
    status, provider_name, transaction_reference,
    created_at, paid_at
)
VALUES(
          booking(k),
          u(1),
          'demo-payment-'||payment_seq,
          purpose_text,
          'DEMO',
          amount_num,
          state_text,
          'DEMO',
          'DEMO-P-'||payment_seq,
          t+NUMTODSINTERVAL(day_offset,'DAY'),
          CASE WHEN state_text='PAID'
                   THEN t+NUMTODSINTERVAL(day_offset,'DAY')+INTERVAL '1' MINUTE END
      )
    RETURNING payment_id INTO result_id;
END;

  PROCEDURE refund(
    payment_key NUMBER,
    amount_num NUMBER,
    day_offset NUMBER,
    label VARCHAR2,
    state_text VARCHAR2 DEFAULT 'COMPLETED'
  ) IS
BEGIN
    refund_seq:=refund_seq+1;

INSERT INTO refunds(
    payment_id, processed_by, request_key,
    amount, reason, status, transaction_reference,
    created_at, completed_at
)
VALUES(
          payment_key,
          u(1),
          'demo-refund-'||refund_seq,
          amount_num,
          'DEMO: '||label,
          state_text,
          CASE WHEN state_text='COMPLETED'
                   THEN 'DEMO-R-'||refund_seq END,
          t+NUMTODSINTERVAL(day_offset,'DAY'),
          CASE WHEN state_text='COMPLETED'
                   THEN t+NUMTODSINTERVAL(day_offset,'DAY')+INTERVAL '1' MINUTE END
      );
END;

  PROCEDURE job(
    car_key NUMBER,
    damage_key NUMBER,
    label VARCHAR2,
    start_offset NUMBER,
    end_offset NUMBER,
    state_text VARCHAR2,
    cost_num NUMBER
  ) IS
    damage_value NUMBER;
    miles NUMBER;
BEGIN
    IF damage_key>0 THEN
      damage_value:=damage(damage_key);
END IF;

SELECT mileage
INTO miles
FROM cars
WHERE car_id=car(car_key);

INSERT INTO maintenance(
    car_id, mechanic_id, damage_id, created_by,
    maintenance_type, description,
    scheduled_start, scheduled_end,
    started_at, completed_at,
    mileage_at_service, next_service_mileage,
    cost, status, completion_notes, created_at
)
VALUES(
          car(car_key),
          u(5),
          damage_value,
          u(1),
          label,
          'DEMO maintenance record',
          d+start_offset,
          d+end_offset,
          CASE WHEN state_text IN ('IN_PROGRESS','COMPLETED')
                   THEN t+NUMTODSINTERVAL(start_offset,'DAY') END,
          CASE WHEN state_text='COMPLETED'
                   THEN t+NUMTODSINTERVAL(end_offset,'DAY') END,
          CASE WHEN state_text='COMPLETED' THEN miles+50 END,
          CASE WHEN state_text='COMPLETED' THEN miles+10000 END,
          cost_num,
          state_text,
          CASE
              WHEN state_text='COMPLETED'
                  THEN 'Demo repair and road test completed'
              WHEN state_text='CANCELLED'
                  THEN 'Demo appointment cancelled before work began'
              END,
          t+NUMTODSINTERVAL(LEAST(start_offset,-1),'DAY')
      );

IF state_text='COMPLETED' THEN
UPDATE cars
SET mileage=miles+50
WHERE car_id=car(car_key);

INSERT INTO mileage_records(
    car_id, recorded_by, mileage,
    source, notes, recorded_at
)
VALUES(
          car(car_key),
          u(5),
          miles+50,
          'MAINTENANCE',
          'DEMO road test',
          t+NUMTODSINTERVAL(end_offset,'DAY')
      );
END IF;
END;

BEGIN
  t:=FROM_TZ(CAST(d AS TIMESTAMP),'Europe/Budapest');

  -- Stop if any existing records are present.
  -- This script never deletes existing data.
FOR x IN (SELECT table_name FROM user_tables) LOOP
    EXECUTE IMMEDIATE
      'SELECT COUNT(*) FROM "'||x.table_name||'"'
      INTO n;

    IF n>0 THEN
      RAISE_APPLICATION_ERROR(
        -20001,
        'Not empty: '||x.table_name||'. No sample data added.'
      );
END IF;
END LOOP;

  -- 1. STAFF AND CUSTOMERS
  person(1,'Admin','admin.demo@example.com','ADMIN');
  person(2,'Manager','manager.demo@example.com','ADMIN');
  person(3,'Inspector','inspector.demo@example.com','INSPECTOR');
  person(4,'InspectorTwo','inspector2.demo@example.com','INSPECTOR');
  person(5,'Mechanic','mechanic.demo@example.com','MECHANIC');
  person(6,'MechanicTwo','mechanic2.demo@example.com','MECHANIC');
  person(7,'Alice','alice.demo@example.com','CUSTOMER');
  person(8,'Ben','ben.demo@example.com','CUSTOMER');
  person(9,'Clara','clara.demo@example.com','CUSTOMER');
  person(10,'Disabled','disabled.demo@example.com','CUSTOMER',0);

  -- 2. LOCATIONS
  branch(1,'Debrecen City Centre','Debrecen');
  branch(2,'Debrecen Airport','Debrecen');
  branch(3,'Budapest Demo Branch','Budapest');
  branch(4,'Szeged Demo Branch','Szeged');

  -- 3. VEHICLE CATEGORIES
  category(1,'Economy',45);
  category(2,'Sedan',95);
  category(3,'SUV',65);
  category(4,'Sports',80);

  -- 4. INSURANCE OPTIONS
  cover(1,'Basic Demo Cover',8);
  cover(2,'Standard Demo Cover',15);
  cover(3,'Premium Demo Cover',25);

  -- 5. VEHICLES
  -- First four match the existing website names, prices and images.
  vehicle(
    1,4,1,'ford-mustang','Ford','Mustang',
    4,'PETROL',80,'ford-mustang'
  );

  vehicle(
    2,2,2,'tesla-model-3','Tesla','Model 3',
    5,'ELECTRIC',95,'tesla-model-3'
  );

  vehicle(
    3,1,1,'toyota-corolla','Toyota','Corolla',
    5,'PETROL',45,'toyota-corolla'
  );

  vehicle(
    4,3,2,'honda-cr-v','Honda','CR-V',
    5,'PETROL',65,'honda-cr-v'
  );

  vehicle(
    5,1,1,'toyota-corolla-02','Toyota','Corolla',
    5,'PETROL',45,'toyota-corolla','RENTED'
  );

  vehicle(
    6,2,2,'tesla-model-3-02','Tesla','Model 3',
    5,'ELECTRIC',95,'tesla-model-3','RENTED'
  );

  vehicle(
    7,3,1,'honda-cr-v-02','Honda','CR-V',
    5,'PETROL',65,'honda-cr-v','MAINTENANCE'
  );

  vehicle(
    8,4,2,'ford-mustang-02','Ford','Mustang',
    4,'PETROL',80,'ford-mustang','OUT_OF_SERVICE'
  );

  vehicle(
    9,1,3,'toyota-corolla-03','Toyota','Corolla',
    5,'PETROL',45,'toyota-corolla'
  );

  vehicle(
    10,2,3,'tesla-model-3-retired','Tesla','Model 3',
    5,'ELECTRIC',95,'tesla-model-3','OUT_OF_SERVICE',0
  );

  vehicle(
    11,3,4,'honda-cr-v-03','Honda','CR-V',
    5,'PETROL',65,'honda-cr-v'
  );

  vehicle(
    12,4,3,'ford-mustang-03','Ford','Mustang',
    4,'PETROL',80,'ford-mustang'
  );

  -- 6. INITIAL MILEAGE RECORDS
FOR k IN 1..12 LOOP
    INSERT INTO mileage_records(
      car_id, recorded_by, mileage, source, notes, recorded_at
    )
    VALUES(
      car(k),
      u(1),
      10000+k*1000-
        CASE WHEN k IN (4,5,6,7,8,9,11) THEN 500 ELSE 0 END,
      'MANUAL',
      'DEMO fleet intake',
      t-INTERVAL '60' DAY
    );
END LOOP;

  -- 7. RESERVATIONS
  -- Offsets are days before/after 2 December 2026.
  reserve(1,7,1,1,7,10,'CONFIRMED');
  reserve(2,8,2,3,4,6,'CONFIRMED');
  reserve(3,9,3,0,10,14,'CONFIRMED');

  reserve(4,7,5,1,-1,2,'IN_PROGRESS');

  -- Deliberately overdue: expected return was yesterday.
  reserve(5,8,6,2,-5,-1,'IN_PROGRESS');

  reserve(6,9,7,2,-8,-5,'COMPLETED');
  reserve(7,7,8,3,-7,-3,'COMPLETED');
  reserve(8,8,9,1,-18,-15,'COMPLETED');
  reserve(9,9,11,0,-12,-10,'COMPLETED');

  reserve(10,7,4,1,12,14,'CANCELLED');
  reserve(11,8,12,0,2,5,'CONFIRMED');
  reserve(12,9,4,2,-28,-25,'COMPLETED');

  -- 8. RENTALS, INSPECTIONS AND MILEAGE HISTORY
  handover(4,0);
  handover(5,0);
  handover(6,1);
  handover(7,1);
  handover(8,1);
  handover(9,1);
  handover(12,1);

  -- 9. DAMAGE REPORTS
  finding(6,'Suspension damage','MAJOR',350,'IN_REPAIR');
  finding(7,'Front bumper damage','MAJOR',600,'OPEN');
  finding(8,'Door dent','MEDIUM',180,'RESOLVED',-12);
  finding(9,'Light surface scuff','MINOR',0,'RESOLVED',-9);

  -- 10. MAINTENANCE
  job(7,6,'Suspension repair',-4,1,'IN_PROGRESS',350);
  job(8,7,'Bumper repair',1,3,'SCHEDULED',600);
  job(9,8,'Dent repair',-14,-12,'COMPLETED',180);
  job(3,0,'Routine service',20,21,'SCHEDULED',90);
  job(4,0,'Cancelled tyre appointment',5,6,'CANCELLED',0);

  -- 11. EXTRA CHARGES
  charge(6,6,'DAMAGE',350,'Suspension damage assessment');
  charge(7,7,'DAMAGE',600,'Bumper damage assessment');
  charge(8,8,'DAMAGE',250,'Original dent estimate','VOID');
  charge(8,8,'DAMAGE',180,'Corrected dent charge');
  charge(9,0,'FUEL',25,'Fuel top-up');
  charge(12,0,'OTHER',30,'Incorrect cleaning charge','VOID');

  -- 12. SIMULATED RENTAL PAYMENTS AND DEPOSITS
FOR k IN 1..12 LOOP
    IF k NOT IN (3,11) THEN
      payment(
        k,'RENTAL',totals(k),
        LEAST(starts(k)-1,-3),'PAID',rentpay(k)
      );

      payment(
        k,'DEPOSIT',200,
        LEAST(starts(k)-1,-3),'PAID',depositpay(k)
      );
END IF;
END LOOP;

  -- Failed, pending and cancelled payment examples.
  payment(3,'RENTAL',totals(3),-1,'FAILED',temp_id);
  payment(11,'RENTAL',totals(11),-1,'PENDING',temp_id);
  payment(10,'RENTAL',totals(10),-4,'CANCELLED',temp_id);

  -- Extra charges and a partial correction refund.
  payment(8,'EXTRA_CHARGES',250,-14,'PAID',extra_id);
  refund(extra_id,70,-11,'Partial refund after charge correction');
  payment(9,'EXTRA_CHARGES',25,-9,'PAID',temp_id);

  -- 13. DEPOSIT RETURNS AND CANCELLATION REFUNDS
  refund(depositpay(6),200,-4,'Deposit returned');

  refund(
    depositpay(7),200,-2,
    'Deposit returned; damage charged separately'
  );

  refund(depositpay(8),200,-14,'Deposit returned');

  refund(
    depositpay(9),100,-9,
    'First half of deposit returned'
  );

  refund(
    depositpay(9),100,-1,
    'Remaining deposit refund awaiting processing','PENDING'
  );

  refund(depositpay(12),200,-24,'Deposit returned');

  refund(
    rentpay(10),totals(10),-2,
    'Cancelled booking rental refund'
  );

  refund(
    depositpay(10),200,-2,
    'Cancelled booking deposit refund'
  );

  -- 14. CONTACT MESSAGES
FOR k IN 1..6 LOOP
    INSERT INTO contact_messages(
      user_id, full_name, email, subject,
      message_body, status, assigned_to,
      resolution_notes, resolved_at, created_at
    )
    VALUES(
      CASE WHEN k>2 THEN u(7) END,
      'Demo Enquirer '||k,
      'enquiry'||k||'@example.com',
      CASE k
        WHEN 1 THEN 'Airport pickup'
        WHEN 2 THEN 'Insurance options'
        WHEN 3 THEN 'Extend my rental'
        WHEN 4 THEN 'Deposit refund'
        WHEN 5 THEN 'Opening hours'
        ELSE 'Booking cancellation'
      END,
      'Fictional enquiry for demonstrating the contact workflow.',
      CASE
        WHEN k<=2 THEN 'NEW'
        WHEN k<=4 THEN 'IN_PROGRESS'
        ELSE 'RESOLVED'
      END,
      CASE WHEN k>2 THEN u(2) END,
      CASE WHEN k>4 THEN 'Demo enquiry answered' END,
      CASE WHEN k>4 THEN t-INTERVAL '1' DAY END,
      t-INTERVAL '3' DAY
    );
END LOOP;

  -- AUTH_SESSIONS intentionally stays empty.
  -- Sessions are created by actual logins.

  -- VALIDATE REFUND LIMITS
SELECT COUNT(*)
INTO n
FROM payments p
WHERE (
          SELECT NVL(SUM(f.amount),0)
          FROM refunds f
          WHERE f.payment_id=p.payment_id
            AND f.status IN ('PENDING','COMPLETED')
      ) > p.amount;

IF n>0 THEN
    RAISE_APPLICATION_ERROR(-20002,'Refund limit check failed');
END IF;

  -- VALIDATE BOOKING OVERLAPS
SELECT COUNT(*)
INTO n
FROM reservations a
         JOIN reservations b
              ON a.car_id=b.car_id
                  AND a.reservation_id<b.reservation_id
                  AND a.start_date<b.end_date
                  AND b.start_date<a.end_date
WHERE a.status IN ('CONFIRMED','IN_PROGRESS')
  AND b.status IN ('CONFIRMED','IN_PROGRESS');

IF n>0 THEN
    RAISE_APPLICATION_ERROR(-20003,'Overlapping bookings found');
END IF;

COMMIT;

DBMS_OUTPUT.PUT_LINE(
    'SAMPLE DATA SAVED. All people, payments and refunds are fictional.'
  );

EXCEPTION
  WHEN OTHERS THEN
    ROLLBACK;
    RAISE;
END;
/

SELECT 'USERS' AS table_name, COUNT(*) AS row_count FROM users
UNION ALL SELECT 'AUTH_SESSIONS',COUNT(*) FROM auth_sessions
UNION ALL SELECT 'LOCATIONS',COUNT(*) FROM locations
UNION ALL SELECT 'CAR_CATEGORIES',COUNT(*) FROM car_categories
UNION ALL SELECT 'CARS',COUNT(*) FROM cars
UNION ALL SELECT 'INSURANCE',COUNT(*) FROM insurance
UNION ALL SELECT 'RESERVATIONS',COUNT(*) FROM reservations
UNION ALL SELECT 'RENTALS',COUNT(*) FROM rentals
UNION ALL SELECT 'INSPECTIONS',COUNT(*) FROM inspections
UNION ALL SELECT 'DAMAGES',COUNT(*) FROM damages
UNION ALL SELECT 'MAINTENANCE',COUNT(*) FROM maintenance
UNION ALL SELECT 'MILEAGE_RECORDS',COUNT(*) FROM mileage_records
UNION ALL SELECT 'RENTAL_CHARGES',COUNT(*) FROM rental_charges
UNION ALL SELECT 'PAYMENTS',COUNT(*) FROM payments
UNION ALL SELECT 'REFUNDS',COUNT(*) FROM refunds
UNION ALL SELECT 'CONTACT_MESSAGES',COUNT(*) FROM contact_messages
ORDER BY 1;

EXIT SUCCESS