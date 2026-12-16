# Identifiants internes aléatoires — migration 010

Appliquer `supabase/client-migrations/202611300010_random_internal_references.sql` **dans le projet CLIENT**, après 002–009, avec le rôle propriétaire. Sauvegarder avant toute migration de production. Cette livraison ne l’applique pas à une base distante.

- Les nouvelles références utilisent des chiffres aléatoires issus de `gen_random_uuid`, sans zéro initial ni deux zéros consécutifs dans la partie générée. Les sept pays et longueurs sont conservés, ainsi que `DEMO` pour LV et `X` pour IT.
- La clé **00** après le pays est conservée volontairement : ces identifiants sont internes et non routables, pas des IBAN bancaires valides. Ne pas les utiliser pour un virement bancaire.
- Un registre privé réserve chaque nouvelle référence atomiquement, empêche sa réutilisation et conserve les anciennes valeurs réservées. Une collision est réessayée ; aucun repli séquentiel à zéros.
- Les anciennes références remplies de zéros sont renouvelées dans une transaction : profil, toutes ses poches par devise, bénéficiaires correspondants, administrateurs et référence de trésorerie. Le même client garde **une seule référence personnelle** pour toutes ses poches.
- Soldes, UUID de comptes/opérations/dossiers, écritures, codes, KYC, habilitations et statuts ne changent pas. Les historiques, motifs libres et résultats d’idempotence ne sont pas réécrits. Des références anciennes peuvent donc rester visibles dans des documents/historiques déjà émis : c’est volontaire pour leur intégrité.
- `client_private.reference_rotations` conserve une correspondance ancienne/nouvelle datée, non modifiable et réservée au propriétaire SQL. Aucune nouvelle route publique ni permission cliente n’est ajoutée. Cette table n’est **pas** un routage automatique : une ancienne référence saisie à nouveau n’est pas silencieusement redirigée. Les bénéficiaires déjà enregistrés sont mis à jour ; toute copie externe doit être actualisée.
- Réexécuter la migration ne renouvelle pas une deuxième fois les valeurs déjà corrigées. La forme des snapshots reste compatible avec le schéma applicatif 9 (aucun changement de contrat RPC).
- Les démonstrations publiques utilisent des valeurs stables non routables sans suites de zéros ; aucune génération aléatoire au rendu ni conservation navigateur.
