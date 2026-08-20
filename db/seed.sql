INSERT INTO menu_items (
  id, name, description, price_cents, category, emoji, dietary, available, sort_order
)
VALUES
  ('sea-salt-chips', 'Sea Salt Chips', 'Kettle-cooked and seriously crunchy', 275, 'Snacks', '🥔', 'Vegan', TRUE, 1),
  ('trail-mix', 'Good Stuff Mix', 'Almonds, cranberries and dark chocolate', 425, 'Snacks', '🥜', 'GF', TRUE, 2),
  ('cheese-crackers', 'Cheddar Crackers', 'Baked, bite-size and extra cheesy', 325, 'Snacks', '🧀', NULL, TRUE, 3),
  ('pretzel-bites', 'Pretzel Bites', 'Crunchy twists with sea salt', 300, 'Snacks', '🥨', 'Vegan', TRUE, 4),
  ('movie-popcorn', 'Butter Popcorn', 'Light, crisp and movie-night buttery', 350, 'Snacks', '🍿', 'GF', TRUE, 5),
  ('protein-bar', 'Peanut Protein Bar', 'Chewy oats with roasted peanuts', 395, 'Snacks', '🍫', NULL, TRUE, 6),
  ('sparkling-water', 'Lime Sparkler', 'Cold sparkling water with real lime', 250, 'Drinks', '🍋', '0 sugar', TRUE, 7),
  ('cold-brew', 'Cold Brew', 'Smooth, bold and lightly sweetened', 450, 'Drinks', '🧊', NULL, TRUE, 8),
  ('berry-soda', 'Berry Soda', 'Small-batch raspberry soda', 350, 'Drinks', '🥤', NULL, TRUE, 9),
  ('spring-water', 'Spring Water', 'Still mineral water, served cold', 200, 'Drinks', '💧', '0 sugar', TRUE, 10),
  ('orange-juice', 'Orange Juice', 'Bright, pulpy and not from concentrate', 375, 'Drinks', '🍊', 'Vegan', TRUE, 11),
  ('peach-tea', 'Peach Iced Tea', 'Black tea with a mellow peach finish', 325, 'Drinks', '🧋', NULL, TRUE, 12),
  ('choc-cookie', 'Chocolate Chunk Cookie', 'Soft-baked with flaky sea salt', 325, 'Treats', '🍪', 'Vegetarian', TRUE, 13),
  ('gummy-bears', 'Fruit Bears', 'Juicy little bears in five flavors', 295, 'Treats', '🐻', NULL, TRUE, 14),
  ('fudge-brownie', 'Fudge Brownie', 'Rich chocolate with a crackly top', 375, 'Treats', '🍫', 'Vegetarian', TRUE, 15),
  ('glazed-donut', 'Glazed Donut', 'Soft, fluffy and simply glazed', 350, 'Treats', '🍩', 'Vegetarian', TRUE, 16),
  ('fruit-chews', 'Fruit Chews', 'Individually wrapped tropical chews', 225, 'Treats', '🍬', 'Vegan', TRUE, 17),
  ('oat-bar', 'Blueberry Oat Bar', 'Jammy, crumbly and not too sweet', 375, 'Treats', '🫐', 'Vegan', FALSE, 18)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price_cents = EXCLUDED.price_cents,
  category = EXCLUDED.category,
  emoji = EXCLUDED.emoji,
  dietary = EXCLUDED.dietary,
  available = EXCLUDED.available,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();

INSERT INTO promo_codes (
  code, discount_type, discount_value, valid_from, valid_to
)
VALUES
  ('WELCOME10', 'percentage', 10, '2025-01-01T00:00:00Z', '2035-01-01T00:00:00Z'),
  ('TAKE2', 'fixed', 200, '2025-01-01T00:00:00Z', '2035-01-01T00:00:00Z')
ON CONFLICT (code) DO UPDATE SET
  discount_type = EXCLUDED.discount_type,
  discount_value = EXCLUDED.discount_value,
  valid_from = EXCLUDED.valid_from,
  valid_to = EXCLUDED.valid_to;
