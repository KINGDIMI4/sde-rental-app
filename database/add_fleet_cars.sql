
SET SERVEROUTPUT ON;

DECLARE
v_count NUMBER;
    v_code VARCHAR2(3);
    v_brand VARCHAR2(50);
    v_model VARCHAR2(50);
    v_reg VARCHAR2(30);
    v_slug VARCHAR2(100);
    v_rate NUMBER;
    v_seats NUMBER;
    v_transmission VARCHAR2(20);
    v_fuel VARCHAR2(20);
    v_color VARCHAR2(30);
    v_exists NUMBER;
BEGIN
FOR c IN (
        SELECT category_id, category_name
        FROM RIDEGO_APP.car_categories
        WHERE category_id IN (1, 2, 3, 4)
        ORDER BY category_id
    ) LOOP

SELECT COUNT(*) INTO v_count
FROM RIDEGO_APP.cars
WHERE category_id = c.category_id;

CASE c.category_id
            WHEN 1 THEN v_code := 'ECO';
WHEN 2 THEN v_code := 'SDN';
WHEN 3 THEN v_code := 'SUV';
WHEN 4 THEN v_code := 'SPT';
END CASE;

        IF v_count < 25 THEN
            FOR i IN (v_count + 1)..25 LOOP

                CASE c.category_id
                    WHEN 1 THEN
                        CASE MOD(i - 1, 10)
                            WHEN 0 THEN v_brand := 'Toyota'; v_model := 'Yaris';
WHEN 1 THEN v_brand := 'Volkswagen'; v_model := 'Polo';
WHEN 2 THEN v_brand := 'Hyundai'; v_model := 'i20';
WHEN 3 THEN v_brand := 'Skoda'; v_model := 'Fabia';
WHEN 4 THEN v_brand := 'Renault'; v_model := 'Clio';
WHEN 5 THEN v_brand := 'Opel'; v_model := 'Corsa';
WHEN 6 THEN v_brand := 'Kia'; v_model := 'Rio';
WHEN 7 THEN v_brand := 'Peugeot'; v_model := '208';
WHEN 8 THEN v_brand := 'Suzuki'; v_model := 'Swift';
WHEN 9 THEN v_brand := 'Dacia'; v_model := 'Sandero';
END CASE;
WHEN 2 THEN
                        CASE MOD(i - 1, 10)
                            WHEN 0 THEN v_brand := 'Toyota'; v_model := 'Corolla';
WHEN 1 THEN v_brand := 'Skoda'; v_model := 'Octavia';
WHEN 2 THEN v_brand := 'Volkswagen'; v_model := 'Passat';
WHEN 3 THEN v_brand := 'BMW'; v_model := '3 Series';
WHEN 4 THEN v_brand := 'Audi'; v_model := 'A4';
WHEN 5 THEN v_brand := 'Mercedes-Benz'; v_model := 'C-Class';
WHEN 6 THEN v_brand := 'Hyundai'; v_model := 'Elantra';
WHEN 7 THEN v_brand := 'Honda'; v_model := 'Civic';
WHEN 8 THEN v_brand := 'Mazda'; v_model := '6';
WHEN 9 THEN v_brand := 'Tesla'; v_model := 'Model 3';
END CASE;
WHEN 3 THEN
                        CASE MOD(i - 1, 10)
                            WHEN 0 THEN v_brand := 'Toyota'; v_model := 'RAV4';
WHEN 1 THEN v_brand := 'Honda'; v_model := 'CR-V';
WHEN 2 THEN v_brand := 'Hyundai'; v_model := 'Tucson';
WHEN 3 THEN v_brand := 'Kia'; v_model := 'Sportage';
WHEN 4 THEN v_brand := 'Nissan'; v_model := 'Qashqai';
WHEN 5 THEN v_brand := 'Volkswagen'; v_model := 'Tiguan';
WHEN 6 THEN v_brand := 'Skoda'; v_model := 'Kodiaq';
WHEN 7 THEN v_brand := 'Mazda'; v_model := 'CX-5';
WHEN 8 THEN v_brand := 'Ford'; v_model := 'Kuga';
WHEN 9 THEN v_brand := 'Volvo'; v_model := 'XC60';
END CASE;
WHEN 4 THEN
                        CASE MOD(i - 1, 10)
                            WHEN 0 THEN v_brand := 'Ford'; v_model := 'Mustang';
WHEN 1 THEN v_brand := 'BMW'; v_model := 'Z4';
WHEN 2 THEN v_brand := 'Porsche'; v_model := '718 Cayman';
WHEN 3 THEN v_brand := 'Audi'; v_model := 'TT';
WHEN 4 THEN v_brand := 'Toyota'; v_model := 'GR Supra';
WHEN 5 THEN v_brand := 'Chevrolet'; v_model := 'Camaro';
WHEN 6 THEN v_brand := 'Nissan'; v_model := 'Z';
WHEN 7 THEN v_brand := 'Mercedes-Benz'; v_model := 'AMG CLA 45';
WHEN 8 THEN v_brand := 'BMW'; v_model := 'M4';
WHEN 9 THEN v_brand := 'Alpine'; v_model := 'A110';
END CASE;
END CASE;

                v_reg := 'RGO-' || v_code || '-' || LPAD(i, 3, '0');
                v_slug := LOWER(c.category_name) || '-fleet-' || LPAD(i, 3, '0');

CASE c.category_id
                    WHEN 1 THEN v_rate := 40 + MOD(i, 5) * 2;
WHEN 2 THEN v_rate := 85 + MOD(i, 5) * 3;
WHEN 3 THEN v_rate := 60 + MOD(i, 5) * 3;
WHEN 4 THEN v_rate := 80 + MOD(i, 6) * 5;
END CASE;

                v_seats := CASE WHEN c.category_id = 4 THEN 4 ELSE 5 END;
                v_transmission := CASE WHEN MOD(i, 3) = 0 THEN 'MANUAL' ELSE 'AUTOMATIC' END;
                v_fuel := CASE WHEN c.category_id = 4 THEN 'PETROL'
                               WHEN MOD(i, 4) = 0 THEN 'HYBRID'
                               WHEN MOD(i, 4) = 2 THEN 'DIESEL'
                               ELSE 'PETROL' END;

                v_color := CASE MOD(i, 6)
                    WHEN 0 THEN 'Black'
                    WHEN 1 THEN 'White'
                    WHEN 2 THEN 'Silver'
                    WHEN 3 THEN 'Grey'
                    WHEN 4 THEN 'Blue'
                    ELSE 'Red'
END;

SELECT COUNT(*) INTO v_exists
FROM RIDEGO_APP.cars
WHERE registration_number = v_reg OR slug = v_slug;

IF v_exists = 0 THEN
                    INSERT INTO RIDEGO_APP.cars (
                        category_id, location_id, registration_number,
                        slug, brand, model, production_year, seats,
                        transmission, fuel_type, mileage, fuel_level,
                        daily_rate, deposit_amount, status, is_active, color
                    ) VALUES (
                        c.category_id, MOD(i - 1, 4) + 1, v_reg,
                        v_slug, v_brand, v_model, 2021 + MOD(i, 5),
                        v_seats, v_transmission, v_fuel,
                        15000 + i * 2300, 60 + MOD(i * 7, 41),
                        v_rate,
                        CASE c.category_id
                            WHEN 1 THEN 250
                            WHEN 2 THEN 500
                            WHEN 3 THEN 450
                            ELSE 700
                        END,
                        'AVAILABLE', 1, v_color
                    );
END IF;
END LOOP;
END IF;
END LOOP;

COMMIT;
DBMS_OUTPUT.PUT_LINE('Fleet insertion completed.');
EXCEPTION
    WHEN OTHERS THEN
        ROLLBACK;
        DBMS_OUTPUT.PUT_LINE('ERROR: ' || SQLERRM);
        RAISE;
END;
/
