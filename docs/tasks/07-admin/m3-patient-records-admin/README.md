# Epic: Patient records and documents (Admin)

Module: Admin / Support Portal

<!-- TASK_TABLE:START -->
## Tasks

| ID | Task | Pri | Status | Blocked by | Depends on | AC | TC |
| -- | ---- | --- | ------ | ---------- | ---------- | -- | -- |
| [ADM-111](ADM-111-records-tab-list-columns-and-category-tiles.md) | Records tab: list, columns and category tiles | P0 | READY FOR REVIEW | none (portal.records.documents documented) | SHR-002, SHR-007, SHR-011, FND-013, FND-012 | 8 | 8 |
| [ADM-112](ADM-112-records-tabs-search-and-filters.md) | Records: tabs, search and filters | P1 | READY FOR REVIEW | none | ADM-111, FND-013 | 7 | 9 |
| [ADM-113](ADM-113-records-document-viewer-and-download.md) | Records: document viewer and download | P0 | READY FOR REVIEW | none (portal.records.view, portal.records.download documented) | ADM-111, FND-016, FND-015 | 8 | 9 |
| [ADM-114](ADM-114-upload-dialog-for-a-patient-fields-and-validation.md) | Upload dialog for a patient: fields and validation | P0 | READY FOR REVIEW | none for the fields; saved note and document date depend on an ERP answer (Open  | ADM-111, FND-013, FND-017, FND-016, ADM-125 | 8 | 9 |
| [ADM-115](ADM-115-upload-transfer-progress-errors-and-retry.md) | Upload transfer: progress, errors and retry | P0 | READY FOR REVIEW | none (files.init_upload, signed PUT, files.complete documented) | ADM-114, FND-016, FND-017, FND-001 | 8 | 9 |
| [ADM-116](ADM-116-rename-a-document.md) | Rename a document | P1 | READY FOR REVIEW | ERP C29 (Records rename/move/delete not built; capability document.manage exists | ADM-111, FND-013, FND-015 | 6 | 7 |
| [ADM-117](ADM-117-move-a-document-to-another-category.md) | Move a document to another category | P1 | READY FOR REVIEW | ERP C29 (Records rename/move/delete not built) | ADM-111, ADM-125, FND-013, FND-015 | 6 | 7 |
| [ADM-118](ADM-118-delete-a-clinic-document.md) | Delete a clinic document | P1 | READY FOR REVIEW | ERP C29 (Records rename/move/delete not built) | ADM-111, FND-013, FND-015 | 7 | 8 |
| [ADM-119](ADM-119-remove-a-patient-upload-with-a-reason.md) | Remove a patient upload with a reason | P1 | READY FOR REVIEW | ERP C29 (Records rename/move/delete not built; capability document.manage 'remov | ADM-111, ADM-118, FND-013, FND-015 | 7 | 8 |
| [ADM-120](ADM-120-records-notifications-and-audit-expectations.md) | Records notifications and audit expectations | P2 | WAITING EXTERNAL | ERP: notification event for 'patient uploaded a document' and confirmation of au | FND-014, FND-015, ADM-113, ADM-114, ADM-115 | 5 | 5 |
| [ADM-121](ADM-121-patient-deleted-uploads-archived-copy-and-history.md) | Patient-deleted uploads: archived copy and history | P2 | WAITING EXTERNAL | ERP C29 (records lifecycle) and the patient app delete flow; no ERP task id for  | ADM-111, ADM-113, ADM-127 | 4 | 5 |
| [ADM-122](ADM-122-records-authorization-and-scope-test-suite.md) | Records authorization and scope test suite | P0 | READY FOR REVIEW | none | ADM-111, ADM-113, ADM-114, ADM-115, SHR-012, FND-012 | 5 | 6 |
<!-- TASK_TABLE:END -->
