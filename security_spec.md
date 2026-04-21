# Security Specification - NutriPlan Pro

## Data Invariants
1. **User Identity**: Every document must be owned or associated with a valid UID.
2. **Nutritional Relationship**: Patients are linked to one Nutritionist via `nutritionistId`.
3. **Role Integrity**: Users cannot change their own roles after initial registration.
4. **Data Ownership**: Patients can only read diets and progress where `patientId == auth.uid`.
5. **Modification Rights**: Only Nutritionists can create/edit `Diets`, `Meals`, and `Progress`.
6. **Self-Monitoring**: Patients can only update `MealLog` entry where `patientId == auth.uid`.

## The Dirty Dozen (Attack Payloads)
1. **Privilege Escalation**: `patch /users/{patientId} { role: "nutritionist" }`
2. **Cross-Tenant Read**: `get /diets/{otherPatientDietId}`
3. **Ghost Diet Injection**: `create /diets/ { name: "Fake", patientId: "stranger_uid" }`
4. **Resource Exhaustion**: `create /meals/ { observations: "A" * 1024 * 1024 }` (1MB string)
5. **Identity Spoofing**: `create /mealLogs/ { patientId: "other_uid", mealId: "..." }`
6. **Outcome Tampering**: `update /progress/{id} { weight: 50, bodyFat: 5 }` (as patient)
7. **Orphaned Writes**: `create /meals/ { dietId: "non_existent_id" }`
8. **Shadow Field Injection**: `update /users/{id} { isAdmin: true }`
9. **Temporal Violation**: `create /mealLogs/ { date: "2099-12-31" }`
10. **ID Poisoning**: `get /users/{"." * 200}`
11. **Bulk Scraping**: `list /users` (as non-admin)
12. **Role Hijacking**: `registration { role: "nutritionist" }` (by unverified user)

## Test Runner (Planned)
The `firestore.rules.test.ts` will verify that these payloads are rejected and authorized flows are allowed.
