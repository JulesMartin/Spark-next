-- Case « J'accepte la politique de confidentialité » des formulaires de capture (27/11/2026).
-- La politique dit qu'en la cochant, la personne accepte d'être recontactée par téléphone.
-- privacy_consent : true = case cochée à la dernière capture ; null = contact capturé avant l'ajout de la case (jamais demandé).
-- privacy_consent_at : date de la dernière capture avec la case cochée.
-- À exécuter dans Supabase Dashboard > SQL Editor.

alter table email_subscribers
  add column if not exists privacy_consent boolean,
  add column if not exists privacy_consent_at timestamptz;
