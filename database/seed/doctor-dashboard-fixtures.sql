-- Doctor Dashboard development fixtures.
-- Run after schema.sql and seed.sql in medichannel_db.
-- The rows cover historical, current and future sessions for every active
-- Doctor. Medical fields remain ciphertext placeholders by design.

BEGIN;
SET TIME ZONE 'UTC';

-- Repair accounts created by the Admin screen before the Doctor profile
-- bootstrap was added. Without a doctors row, the Doctor workspace correctly
-- rejects the account because there is no safe session ownership to resolve.
INSERT INTO doctors (user_id, specialisation_id, slmc_number, qualifications,
                     experience_years, consultation_fee, bio)
SELECT u.id,
       (SELECT id FROM specialisations WHERE is_active ORDER BY id LIMIT 1),
       'PENDING-' || u.id,
       'Profile pending manager setup',
       0,
       0.00,
       'Doctor profile pending manager setup.'
FROM users u
WHERE u.role = 'DOCTOR'
  AND u.active = TRUE
  AND NOT EXISTS (SELECT 1 FROM doctors d WHERE d.user_id = u.id)
  AND EXISTS (SELECT 1 FROM specialisations WHERE is_active);

DO $$
DECLARE
    doctor_row RECORD;
    new_session_id BIGINT;
    room_id BIGINT;
    patient_one BIGINT;
    patient_two BIGINT;
BEGIN
    SELECT MIN(id) INTO patient_one FROM patients;
    SELECT MIN(id) INTO patient_two FROM patients WHERE id <> patient_one;

    FOR doctor_row IN SELECT id FROM doctors WHERE is_active = TRUE LOOP
        -- Historical online session.
        IF NOT EXISTS (
            SELECT 1 FROM sessions
            WHERE doctor_id = doctor_row.id
              AND session_date = CURRENT_DATE - 1
              AND session_type = 'ONLINE'
        ) THEN
            INSERT INTO sessions (doctor_id, room_id, session_date, start_time, end_time,
                                  session_type, max_patients, minutes_per_patient,
                                  delay_minutes, consultation_fee, status,
                                  next_appointment_number, now_serving_number)
            SELECT doctor_row.id, NULL, CURRENT_DATE - 1, '18:00', '20:00', 'ONLINE',
                   10, 15, 0, d.consultation_fee, 'COMPLETED', 3, 2
            FROM doctors d WHERE d.id = doctor_row.id
            RETURNING id INTO new_session_id;

            IF patient_one IS NOT NULL THEN
                INSERT INTO appointments (session_id, patient_id, appointment_number,
                                          reason_for_visit_ciphertext, appointment_status,
                                          payment_status, payment_method, booked_at,
                                          arrived_at, estimated_at)
                VALUES (new_session_id, patient_one, 1, 'FIXTURE_CIPHERTEXT_HISTORY_1',
                        'COMPLETED', 'PAID', 'CARD', CURRENT_TIMESTAMP - INTERVAL '2 days',
                        CURRENT_TIMESTAMP - INTERVAL '1 day', CURRENT_TIMESTAMP - INTERVAL '1 day')
                ON CONFLICT (session_id, appointment_number) DO NOTHING;
            END IF;

            IF patient_two IS NOT NULL THEN
                INSERT INTO appointments (session_id, patient_id, appointment_number,
                                          reason_for_visit_ciphertext, appointment_status,
                                          payment_status, booked_at, estimated_at)
                VALUES (new_session_id, patient_two, 2, 'FIXTURE_CIPHERTEXT_HISTORY_2',
                        'NO_SHOW', 'PENDING', CURRENT_TIMESTAMP - INTERVAL '2 days',
                        CURRENT_TIMESTAMP - INTERVAL '1 day')
                ON CONFLICT (session_id, appointment_number) DO NOTHING;
            END IF;
        END IF;

        -- Current online session, useful for testing the real Doctor queue and chat.
        IF NOT EXISTS (
            SELECT 1 FROM sessions
            WHERE doctor_id = doctor_row.id
              AND session_date = CURRENT_DATE
              AND start_time = '18:00'
        ) THEN
            INSERT INTO sessions (doctor_id, room_id, session_date, start_time, end_time,
                                  session_type, max_patients, minutes_per_patient,
                                  delay_minutes, consultation_fee, status,
                                  next_appointment_number, now_serving_number)
            SELECT doctor_row.id, NULL, CURRENT_DATE, '18:00', '20:00', 'ONLINE',
                   10, 15, 0, d.consultation_fee, 'IN_PROGRESS', 3, 0
            FROM doctors d WHERE d.id = doctor_row.id
            RETURNING id INTO new_session_id;

            IF patient_one IS NOT NULL THEN
                INSERT INTO appointments (session_id, patient_id, appointment_number,
                                          reason_for_visit_ciphertext, appointment_status,
                                          payment_status, booked_at, estimated_at)
                VALUES (new_session_id, patient_one, 1, 'FIXTURE_CIPHERTEXT_CURRENT_1',
                        'BOOKED', 'PENDING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                ON CONFLICT (session_id, appointment_number) DO NOTHING;
            END IF;

            IF patient_two IS NOT NULL THEN
                INSERT INTO appointments (session_id, patient_id, appointment_number,
                                          reason_for_visit_ciphertext, appointment_status,
                                          payment_status, booked_at, estimated_at)
                VALUES (new_session_id, patient_two, 2, 'FIXTURE_CIPHERTEXT_CURRENT_2',
                        'BOOKED', 'PENDING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + INTERVAL '15 minutes')
                ON CONFLICT (session_id, appointment_number) DO NOTHING;
            END IF;
        END IF;

        -- Future physical session for date filtering and booking tests.
        -- Pick a room that is free for this fixture's future time slot. The
        -- database exclusion constraint must also be respected across doctors.
        room_id := NULL;
        SELECT r.id INTO room_id
        FROM rooms r
        WHERE r.is_active = TRUE
          AND NOT EXISTS (
              SELECT 1
              FROM sessions existing_session
              WHERE existing_session.room_id = r.id
                AND existing_session.session_date = CURRENT_DATE + 3
                AND existing_session.start_time = '14:00'
                AND existing_session.end_time = '16:00'
          )
        ORDER BY r.id
        LIMIT 1;

        IF room_id IS NOT NULL AND NOT EXISTS (
            SELECT 1 FROM sessions
            WHERE doctor_id = doctor_row.id
              AND session_date = CURRENT_DATE + 3
              AND session_type = 'PHYSICAL'
        ) THEN
            INSERT INTO sessions (doctor_id, room_id, session_date, start_time, end_time,
                                  session_type, max_patients, minutes_per_patient,
                                  delay_minutes, consultation_fee, status,
                                  next_appointment_number, now_serving_number)
            SELECT doctor_row.id, room_id, CURRENT_DATE + 3, '14:00', '16:00', 'PHYSICAL',
                   10, 15, 0, d.consultation_fee, 'SCHEDULED', 2, 0
            FROM doctors d WHERE d.id = doctor_row.id
            RETURNING id INTO new_session_id;

            IF patient_one IS NOT NULL THEN
                INSERT INTO appointments (session_id, patient_id, appointment_number,
                                          reason_for_visit_ciphertext, appointment_status,
                                          payment_status, booked_at, estimated_at)
                VALUES (new_session_id, patient_one, 1, 'FIXTURE_CIPHERTEXT_FUTURE_1',
                        'BOOKED', 'PENDING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + INTERVAL '3 days')
                ON CONFLICT (session_id, appointment_number) DO NOTHING;
            END IF;
        END IF;
    END LOOP;
END $$;

SELECT setval(pg_get_serial_sequence('doctors', 'id'), COALESCE((SELECT MAX(id) FROM doctors), 1), TRUE);
SELECT setval(pg_get_serial_sequence('sessions', 'id'), COALESCE((SELECT MAX(id) FROM sessions), 1), TRUE);
SELECT setval(pg_get_serial_sequence('appointments', 'id'), COALESCE((SELECT MAX(id) FROM appointments), 1), TRUE);

COMMIT;
