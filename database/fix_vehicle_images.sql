WHENEVER OSERROR EXIT FAILURE
WHENEVER SQLERROR EXIT SQL.SQLCODE ROLLBACK
SET DEFINE OFF
SET FEEDBACK ON
UPDATE cars SET image_url='/images/fleet/toyota-yaris.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Toyota Yaris');
UPDATE cars SET image_url='/images/fleet/volkswagen-polo.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Volkswagen Polo');
UPDATE cars SET image_url='/images/fleet/hyundai-i20.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Hyundai i20');
UPDATE cars SET image_url='/images/fleet/skoda-fabia.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Skoda Fabia');
UPDATE cars SET image_url='/images/fleet/renault-clio.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Renault Clio');
UPDATE cars SET image_url='/images/fleet/opel-corsa.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Opel Corsa');
UPDATE cars SET image_url='/images/fleet/kia-rio.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Kia Rio');
UPDATE cars SET image_url='/images/fleet/peugeot-208.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Peugeot 208');
UPDATE cars SET image_url='/images/fleet/suzuki-swift.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Suzuki Swift');
UPDATE cars SET image_url='/images/fleet/dacia-sandero.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Dacia Sandero');
UPDATE cars SET image_url='/images/fleet/skoda-octavia.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Skoda Octavia');
UPDATE cars SET image_url='/images/fleet/volkswagen-passat.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Volkswagen Passat');
UPDATE cars SET image_url='/images/fleet/bmw-3-series.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('BMW 3 Series');
UPDATE cars SET image_url='/images/fleet/audi-a4.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Audi A4');
UPDATE cars SET image_url='/images/fleet/mercedes-benz-c-class.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Mercedes-Benz C-Class');
UPDATE cars SET image_url='/images/fleet/hyundai-elantra.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Hyundai Elantra');
UPDATE cars SET image_url='/images/fleet/honda-civic.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Honda Civic');
UPDATE cars SET image_url='/images/fleet/mazda-6.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Mazda 6');
UPDATE cars SET image_url='/images/fleet/toyota-rav4.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Toyota RAV4');
UPDATE cars SET image_url='/images/fleet/hyundai-tucson.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Hyundai Tucson');
UPDATE cars SET image_url='/images/fleet/kia-sportage.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Kia Sportage');
UPDATE cars SET image_url='/images/fleet/nissan-qashqai.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Nissan Qashqai');
UPDATE cars SET image_url='/images/fleet/volkswagen-tiguan.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Volkswagen Tiguan');
UPDATE cars SET image_url='/images/fleet/skoda-kodiaq.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Skoda Kodiaq');
UPDATE cars SET image_url='/images/fleet/mazda-cx-5.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Mazda CX-5');
UPDATE cars SET image_url='/images/fleet/ford-kuga.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Ford Kuga');
UPDATE cars SET image_url='/images/fleet/volvo-xc60.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Volvo XC60');
UPDATE cars SET image_url='/images/fleet/bmw-z4.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('BMW Z4');
UPDATE cars SET image_url='/images/fleet/porsche-718-cayman.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Porsche 718 Cayman');
UPDATE cars SET image_url='/images/fleet/audi-tt.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Audi TT');
UPDATE cars SET image_url='/images/fleet/toyota-gr-supra.png' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Toyota GR Supra');
UPDATE cars SET image_url='/images/fleet/chevrolet-camaro.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Chevrolet Camaro');
UPDATE cars SET image_url='/images/fleet/nissan-z.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Nissan Z');
UPDATE cars SET image_url='/images/fleet/mercedes-benz-amg-cla-45.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Mercedes-Benz AMG CLA 45');
UPDATE cars SET image_url='/images/fleet/bmw-m4.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('BMW M4');
UPDATE cars SET image_url='/images/fleet/alpine-a110.jpg' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Alpine A110');
UPDATE cars SET image_url='/images/tesla-model-3.png' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Tesla Model 3');
UPDATE cars SET image_url='/images/honda-cr-v.png' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Honda CR-V');
UPDATE cars SET image_url='/images/toyota-corolla.png' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Toyota Corolla');
UPDATE cars SET image_url='/images/ford-mustang.png' WHERE image_url IS NULL AND UPPER(TRIM(brand || ' ' || model))=UPPER('Ford Mustang');
COMMIT;
SELECT COUNT(*) AS total_cars FROM cars;
SELECT COUNT(*) AS cars_without_images FROM cars WHERE image_url IS NULL;
EXIT SUCCESS
