BEGIN;
CREATE TABLE IF NOT EXISTS products (
  id integer PRIMARY KEY CHECK (id > 0),
  category text NOT NULL CHECK (category IN ('necklaces','rings','bracelets','earrings','bridal')),
  name_en text NOT NULL CHECK (length(name_en) > 0),
  name_ps text NOT NULL CHECK (length(name_ps) > 0),
  name_fa text NOT NULL CHECK (length(name_fa) > 0),
  karat integer NOT NULL CHECK (karat IN (18,22,24)),
  weight_grams numeric(10,3) NOT NULL CHECK (weight_grams > 0),
  making_charge_afn numeric(12,2) NOT NULL CHECK (making_charge_afn >= 0),
  image_position text NOT NULL CHECK (image_position IN ('0% 0%','50% 0%','100% 0%','0% 100%','50% 100%','100% 100%')),
  active boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS store_settings (
  id integer PRIMARY KEY CHECK (id = 1),
  gold_24k_afn numeric(12,2) NOT NULL CHECK (gold_24k_afn BETWEEN 1 AND 1000000),
  whatsapp_phone text NOT NULL CHECK (whatsapp_phone ~ '^[1-9][0-9]{7,14}$'),
  sample_catalog boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);
COMMIT;
