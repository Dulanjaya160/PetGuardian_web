-- Add enhanced disease detection fields to ai_symptom_scans table
ALTER TABLE ai_symptom_scans
ADD COLUMN is_emergency BOOLEAN DEFAULT FALSE,
ADD COLUMN confidence_level VARCHAR(20),
ADD COLUMN home_care TEXT,
ADD COLUMN urgency_message VARCHAR(255);

-- Add index for emergency queries
CREATE INDEX idx_symptom_scans_emergency ON ai_symptom_scans(is_emergency, created_at DESC);

-- Add index for pet emergency scans
CREATE INDEX idx_symptom_scans_pet_emergency ON ai_symptom_scans(pet_id, is_emergency, created_at DESC);
