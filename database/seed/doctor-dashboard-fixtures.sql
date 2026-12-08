-- =============================================================
-- Doctor Dashboard development fixtures.
-- Run after schema.sql and seed.sql in medichannel_db.
-- Rows cover historical, current and future sessions for every active
-- doctor. Medical fields remain ciphertext placeholders by design.
-- =============================================================

BEGIN;
SET TIME ZONE 'UTC';

-- Repair accounts created by the Admin screen before the Doctor profile
-- bootstrap was added. Without a doctors row, the Doctor workspace rejects
-- the account because there is no safe session ownership to resolve.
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
    doctor_row     RECORD;
    new_session_id BIGINT;
    v_room_id      BIGINT;
    patient_one    BIGINT;
    patient_two    BIGINT;
BEGIN
    SELECT MIN(id) INTO patient_one FROM patients;
    SELECT MIN(id) INTO patient_two FROM patients WHERE id <> patient_one;

    FOR doctor_row IN SELECT id FROM doctors WHERE is_active = TRUE LOOP

        -- Historical online session (yesterday 18:00-20:00).
        -- Overlap test, not exact-match: the doctor exclusion constraint
        -- rejects any overlapping non-cancelled session.
        IF NOT EXISTS (
            SELECT 1 FROM sessions s
            WHERE s.doctor_id = doctor_row.id
              AND s.session_date = CURRENT_DATE - 1
              AND s.status <> 'CANCELLED'
              AND s.start_time < TIME '20:00'
              AND s.end_time   > TIME '18:00'
        ) THEN
            INSERT INTO sessions (doctor_id, room_id, session_date, start_time, end_time,
                                  session_type, max_patients, minutes_per_patient,
                                  delay_minutes, consultation_fee, status,
                                  next_appointment_number, now_serving_number)
            SELECT doctor_row.id, NULL, CURRENT_DATE - 1, TIME '18:00', TIME '20:00', 'ONLINE',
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

        -- Current online session (today 18:00-20:00), for the live queue and chat.
        IF NOT EXISTS (
            SELECT 1 FROM sessions s
            WHERE s.doctor_id = doctor_row.id
              AND s.session_date = CURRENT_DATE
              AND s.status <> 'CANCELLED'
              AND s.start_time < TIME '20:00'
              AND s.end_time   > TIME '18:00'
        ) THEN
            INSERT INTO sessions (doctor_id, room_id, session_date, start_time, end_time,
                                  session_type, max_patients, minutes_per_patient,
                                  delay_minutes, consultation_fee, status,
                                  next_appointment_number, now_serving_number)
            SELECT doctor_row.id, NULL, CURRENT_DATE, TIME '18:00', TIME '20:00', 'ONLINE',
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
                        'BOOKED', 'PENDING', CURRENT_TIMESTAMP,
                        CURRENT_TIMESTAMP + INTERVAL '15 minutes')
                ON CONFLICT (session_id, appointment_number) DO NOTHING;
            END IF;
        END IF;

        -- Future physical session (in 3 days, 14:00-16:00) for date filtering and booking tests.
        -- Choose a room with no overlapping non-cancelled session. A room that
        -- only matches on the exact slot is not enough: an overlapping booking
        -- would violate ex_room_session_overlap and abort the whole script.
        v_room_id := NULL;
        SELECT r.id INTO v_room_id
        FROM rooms r
        WHERE r.is_active = TRUE
          AND NOT EXISTS (
              SELECT 1 FROM sessions es
              WHERE es.room_id = r.id
                AND es.session_date = CURRENT_DATE + 3
                AND es.status <> 'CANCELLED'
                AND es.start_time < TIME '16:00'
                AND es.end_time   > TIME '14:00'
          )
        ORDER BY r.id
        LIMIT 1;

        IF v_room_id IS NOT NULL
           AND NOT EXISTS (
               SELECT 1 FROM sessions ds
               WHERE ds.doctor_id = doctor_row.id
                 AND ds.session_date = CURRENT_DATE + 3
                 AND ds.status <> 'CANCELLED'
                 AND ds.start_time < TIME '16:00'
                 AND ds.end_time   > TIME '14:00'
           ) THEN
            INSERT INTO sessions (doctor_id, room_id, session_date, start_time, end_time,
                                  session_type, max_patients, minutes_per_patient,
                                  delay_minutes, consultation_fee, status,
                                  next_appointment_number, now_serving_number)
            SELECT doctor_row.id, v_room_id, CURRENT_DATE + 3, TIME '14:00', TIME '16:00', 'PHYSICAL',
                   10, 15, 0, d.consultation_fee, 'SCHEDULED', 2, 0
            FROM doctors d WHERE d.id = doctor_row.id
            RETURNING id INTO new_session_id;

            IF patient_one IS NOT NULL THEN
                INSERT INTO appointments (session_id, patient_id, appointment_number,
                                          reason_for_visit_ciphertext, appointment_status,
                                          payment_status, booked_at, estimated_at)
                VALUES (new_session_id, patient_one, 1, 'FIXTURE_CIPHERTEXT_FUTURE_1',
                        'BOOKED', 'PENDING', CURRENT_TIMESTAMP,
                        CURRENT_TIMESTAMP + INTERVAL '3 days')
                ON CONFLICT (session_id, appointment_number) DO NOTHING;
            END IF;
        END IF;
    END LOOP;
END $$;

-- Every appointment should have exactly one payment row (appointments.id is
-- the key of payments). Create the missing rows from the appointment's own
-- status so PAID appointments carry a method and paid_at, which
-- chk_payment_details requires. Existing rows are left unchanged.
INSERT INTO payments (appointment_id, amount, payment_method, payment_status, paid_at)
SELECT a.id,
       s.consultation_fee,
       CASE WHEN a.payment_status = 'PAID' THEN a.payment_method END,
       a.payment_status,
       CASE WHEN a.payment_status = 'PAID'
            THEN COALESCE(a.arrived_at, a.booked_at) END
FROM appointments a
JOIN sessions s ON s.id = a.session_id
WHERE NOT EXISTS (SELECT 1 FROM payments p WHERE p.appointment_id = a.id);

SELECT setval(pg_get_serial_sequence('doctors', 'id'), COALESCE((SELECT MAX(id) FROM doctors), 1), TRUE);
SELECT setval(pg_get_serial_sequence('sessions', 'id'), COALESCE((SELECT MAX(id) FROM sessions), 1), TRUE);
SELECT setval(pg_get_serial_sequence('appointments', 'id'), COALESCE((SELECT MAX(id) FROM appointments), 1), TRUE);
SELECT setval(pg_get_serial_sequence('payments', 'id'), COALESCE((SELECT MAX(id) FROM payments), 1), TRUE);

COMMIT;
