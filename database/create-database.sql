CREATE DATABASE IF NOT EXISTS flexpath_final;
CREATE DATABASE IF NOT EXISTS flexpath_final_test;

USE flexpath_final;


-- 1. Ensure tables exist without dropping existing data
CREATE TABLE IF NOT EXISTS users (
    username VARCHAR(255) PRIMARY KEY,
    password VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS roles (
    username VARCHAR(255) NOT NULL,
    role VARCHAR(250) NOT NULL,
    PRIMARY KEY (username, role),
    FOREIGN KEY (username) REFERENCES users(username) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS modules (
    id VARCHAR(100) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    brand VARCHAR(150) NOT NULL,
    hp INT NOT NULL,
    u INT NOT NULL,
    type VARCHAR(50) NOT NULL,
    image VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS rack_modules (
    instance_id VARCHAR(100) PRIMARY KEY,
    username VARCHAR(255) NOT NULL,
    module_id VARCHAR(100) NOT NULL,
    calibration JSON NOT NULL,
    FOREIGN KEY (username) REFERENCES users(username) ON DELETE CASCADE,
    FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS saved_patches (
    id VARCHAR(100) PRIMARY KEY,
    username VARCHAR(255) NOT NULL,
    name VARCHAR(150) NOT NULL,
    is_public BOOLEAN NOT NULL DEFAULT FALSE,
    patch_data JSON NOT NULL,
    FOREIGN KEY (username) REFERENCES users(username) ON DELETE CASCADE
);

-- 2. Seed starter users/roles if not already present
INSERT IGNORE INTO users (username, password) VALUES
('admin', '$2a$10$WtfXpwqoVVZVo5s5eTP5nehUj4wbEyXSVOLqvVnMm/3k/B8Lw3sba');

INSERT IGNORE INTO roles (username, role) VALUES
('admin', 'ADMIN');

-- 3. Insert new modules or update existing module metadata in-place (no DROP/CASCADE)
INSERT INTO modules (id, name, brand, hp, u, type, image) VALUES
('2hp-buff', 'Buff', '2hp', 2, 3, 'Utility', '/images/modules/2hp-buff.webp'),
('instruments-of-things-24sink', '2.4SINK', 'Instruments of Things', 10, 3, 'Controller', '/images/modules/24sink.webp'),
('doepfer-a-130-8-vca', 'A-130-8 VCA', 'Doepfer', 6, 3, 'VCA', '/images/modules/a-130-8-vca.webp'),
('mutable-instruments-beads', 'Beads', 'Mutable Instruments', 14, 3, 'Effect', '/images/modules/beads.webp'),
('erica-synths-black-hole', 'Black Hole', 'Erica Synths', 16, 3, 'Effect', '/images/modules/black-hole.webp'),
('intellijel-buff-mult-1u', 'Buff Mult 1U', 'Intellijel', 14, 1, 'Utility', '/images/modules/buff-mult-1u.webp'),
('oxi-instruments-coral', 'Coral', 'Oxi Instruments', 14, 3, 'Oscillator', '/images/modules/coral.webp'),
('qubit-electronix-data-bender', 'Data Bender', 'Qubit Electronix', 14, 3, 'Effect', '/images/modules/data-bender.webp'),
('intellijel-fsr-1u', 'FSR 1U', 'Intellijel', 10, 1, 'Controller', '/images/modules/fsr-1u.webp'),
('industrial-music-electronics-hertz-donut', 'Hertz Donut', 'Industrial Music Electronics', 17, 3, 'Oscillator', '/images/modules/hertz-donut.webp'),
('bastl-instruments-ikarie', 'Ikarie', 'Bastl Instruments', 8, 3, 'Filter', '/images/modules/ikarie.webp'),
('xaoc-devices-koszalin', 'Koszalin', 'XAOC Devices', 10, 3, 'Effect', '/images/modules/koszalin.webp'),
('noise-engineering-loquelic-iteritas-percido', 'Loquelic Iteritas Percido', 'Noise Engineering', 20, 3, 'Oscillator', '/images/modules/loquelic-percido.webp'),
('acid-rain-maestro', 'Maestro', 'Acid Rain', 20, 3, 'LFO', '/images/modules/maestro.webp'),
('make-noise-morphagene', 'Morphagene', 'Make Noise', 20, 3, 'Effect', '/images/modules/morphagene.webp'),
('qubit-electronix-nautilus', 'Nautilus', 'Qubit Electronix', 14, 3, 'Effect', '/images/modules/nautilus.webp'),
('ryk-modular-night-rider', 'Night Rider', 'RYK Modular', 16, 3, 'Effect', '/images/modules/night-rider.webp'),
('neutron-sound-orgone-accumulator', 'Orgone Accumulator', 'Neutron Sound', 20, 3, 'Oscillator', '/images/modules/orgone-accumulator.webp'),
('divkid-ochd', 'ochd', 'DivKid', 4, 3, 'LFO', '/images/modules/ochd.webp'),
('xaoc-devices-odessa', 'Odessa', 'XAOC Devices', 24, 3, 'Oscillator', '/images/modules/odessa.webp'),
('4ms-pingable-envelope', 'Pingable Envelope Generator', '4ms', 20, 3, 'Envelope', '/images/modules/peg.webp'),
('bastl-instruments-pizza', 'Pizza', 'Bastl Instruments', 8, 3, 'Oscillator', '/images/modules/pizza.webp'),
('mutable-instruments-plaits', 'Plaits', 'Mutable Instruments', 12, 3, 'Oscillator', '/images/modules/plaits.webp'),
('intellijel-planar', 'Planar', 'Intellijel', 14, 3, 'Controller', '/images/modules/planar.webp'),
('gamechanger-audio-plasma-voice', 'Plasma Voice', 'Gamechanger-Audio', 16, 3, 'Oscillator', '/images/modules/plasma-voice.webp'),
('alm-busy-circuits-pamelas-new-workout', 'Pamela''s New Workout', 'ALM Busy Circuits', 8, 3, 'LFO', '/images/modules/pnw.webp'),
('ritual-electronics-pointeuse', 'Pointeuse', 'Ritual Electronics', 10, 1, 'Utility', '/images/modules/pointeuse.webp'),
('intellijel-quadratt-1u', 'Quadratt 1U', 'Intellijel', 28, 1, 'Utility', '/images/modules/quadratt-1u.webp'),
('mutable-instruments-rings', 'Rings', 'Mutable Instruments', 14, 3, 'Oscillator', '/images/modules/rings.webp'),
('plum-audio-roved', 'Ro''ved', 'Plum Audio', 28, 1, 'Oscillator', '/images/modules/roved.webp'),
('intellijel-shapeshifter', 'Shapeshifter', 'Intellijel', 26, 3, 'Oscillator', '/images/modules/shapeshifter.webp'),
('stochastic-instruments-stochastic-inspiration-generator', 'Stochastic Inspiration Generator', 'Stochastic Instruments', 18, 3, 'Sequencer', '/images/modules/sig.webp'),
('xaoc-devices-sofia', 'Sofia', 'XAOC Devices', 24, 3, 'Oscillator', '/images/modules/sofia.webp'),
('make-noise-spectraphon', 'Spectraphon', 'Make Noise', 34, 3, 'Oscillator', '/images/modules/spectraphon.webp'),
('steady-state-fate-stereo-field', 'Stereo Field', 'Steady State Fate', 10, 3, 'Filter', '/images/modules/stereo-field.webp'),
('make-noise-tempi', 'Tempi', 'Make Noise', 10, 3, 'Clock', '/images/modules/tempi.webp'),
('xaoc-devices-timiszoara', 'Timiszoara', 'XAOC Devices', 10, 3, 'Effect', '/images/modules/timiszoara.webp'),
('steady-state-fate-triptych', 'Triptych', 'Steady State Fate', 14, 3, 'Effect', '/images/modules/triptych.webp'),
('xaoc-devices-zadar', 'Zadar', 'XAOC Devices', 10, 3, 'Envelope', '/images/modules/zadar.webp')
ON DUPLICATE KEY UPDATE
    name = VALUES(name),
    brand = VALUES(brand),
    hp = VALUES(hp),
    u = VALUES(u),
    type = VALUES(type),
    image = VALUES(image);