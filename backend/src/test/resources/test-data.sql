-- Drop tables in reverse foreign-key order so every test starts with a clean slate
DROP TABLE IF EXISTS saved_patches;
DROP TABLE IF EXISTS rack_modules;
DROP TABLE IF EXISTS roles;
DROP TABLE IF EXISTS modules;
DROP TABLE IF EXISTS users;

-- Create tables
CREATE TABLE users (
    username VARCHAR(255) PRIMARY KEY,
    password VARCHAR(255)
);

CREATE TABLE roles (
    username VARCHAR(255) NOT NULL,
    role VARCHAR(250) NOT NULL,
    PRIMARY KEY (username, role),
    FOREIGN KEY (username) REFERENCES users(username) ON DELETE CASCADE
);

CREATE TABLE modules (
    id VARCHAR(100) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    brand VARCHAR(150) NOT NULL,
    hp INT NOT NULL,
    u INT NOT NULL,
    type VARCHAR(50) NOT NULL,
    image VARCHAR(255) NOT NULL
);

CREATE TABLE rack_modules (
    instance_id VARCHAR(100) PRIMARY KEY,
    username VARCHAR(255) NOT NULL,
    module_id VARCHAR(100) NOT NULL,
    calibration JSON NOT NULL,
    FOREIGN KEY (username) REFERENCES users(username) ON DELETE CASCADE,
    FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE
);

CREATE TABLE saved_patches (
    id VARCHAR(100) PRIMARY KEY,
    username VARCHAR(255) NOT NULL,
    name VARCHAR(150) NOT NULL,
    is_public BOOLEAN NOT NULL DEFAULT FALSE,
    patch_data JSON NOT NULL,
    FOREIGN KEY (username) REFERENCES users(username) ON DELETE CASCADE
);

-- Seed dummy users & roles
INSERT INTO users (username, password) VALUES
('admin', 'TEMP_PASSWORD'),
('user', 'TEMP_PASSWORD');

INSERT INTO roles (username, role) VALUES
('admin', 'ADMIN'),
('user', 'USER');

-- Seed 4 dummy modules (mix of 3U and 1U, different brands & types)
INSERT INTO modules (id, name, brand, hp, u, type, image) VALUES
('mutable-instruments-beads', 'Beads', 'Mutable Instruments', 14, 3, 'Effect', '/images/modules/beads.webp'),
('mutable-instruments-plaits', 'Plaits', 'Mutable Instruments', 12, 3, 'Oscillator', '/images/modules/plaits.webp'),
('plum-audio-roved', 'Ro''ved', 'Plum Audio', 28, 1, 'Oscillator', '/images/modules/roved.webp'),
('intellijel-buff-mult-1u', 'Buff Mult 1U', 'Intellijel', 14, 1, 'Utility', '/images/modules/buff-mult-1u.webp');

-- Seed 3 dummy rack_modules (2 for 'user', 1 for 'admin')
INSERT INTO rack_modules (instance_id, username, module_id, calibration) VALUES
('beads-test1', 'user', 'mutable-instruments-beads', '{"isLocked": false, "jacks": [], "customControls": []}'),
('plaits-test2', 'user', 'mutable-instruments-plaits', '{"isLocked": true, "jacks": [{"id": "out-1", "name": "OUT", "type": "output", "x": 50, "y": 80}], "customControls": []}'),
('roved-test3', 'admin', 'plum-audio-roved', '{"isLocked": false, "jacks": [], "customControls": []}');

-- Seed 3 dummy saved_patches (2 for 'user' [1 public, 1 private], 1 for 'admin' [public])
INSERT INTO saved_patches (id, username, name, is_public, patch_data) VALUES
('patch-test1', 'user', 'Ambient Cloud', TRUE, '{"bpm": 120, "caseHp": 104, "notes": "Test public patch", "favorite": true, "patchRack": [], "connections": []}'),
('patch-test2', 'user', 'Private Bassline', FALSE, '{"bpm": 140, "caseHp": 84, "notes": "Test private patch", "favorite": false, "patchRack": [], "connections": []}'),
('patch-test3', 'admin', 'Admin Generative Drone', TRUE, '{"bpm": 90, "caseHp": 104, "notes": "Admin public patch", "favorite": false, "patchRack": [], "connections": []}');