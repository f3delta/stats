# Project rules

## Sheet columns

Use only these columns from the F3 SacTown Data Google Sheet. Ignore every other tab and column.

| Tab | Columns |
| --- | --- |
| Roster | F3 Name, Date Joined, Region |
| Master Data | Post Date, AO Name, PAX Name, FNG, Post, Q, QSource (header "QSource"), Q QSource |
| Sites | AO Name, Day, City, Q Source, Q Source Only, Retired, Challenge |
| Tower Data | PAX Name, 1st F Events, and the 1st F event columns (e.g. Gloom Beach Classic, Tahoe Triple Crown, Half Marathon), Y = attended |

Don't read, store in a snapshot, or display anything else from the sheet. There are no defaults in the code: the tab and column names come from the `TABS` / `COLUMNS` repository variables (`scripts/build.py`), which only let people name the header each of these fields maps to, not add new fields. Tower Data and Sites › Challenge were added for the Tower Challenge (PAX Vault).

## Workflow

- After making changes: bump the version with `scripts/bump.sh` (fill in the CHANGELOG entry), commit, push, open a PR to `main`, and merge it.
