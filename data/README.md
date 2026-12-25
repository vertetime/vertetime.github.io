# VerteTIME data release

VerteTIME is a curated repository of world vertebrate community time series.
This deposit is the v1.0.5 public data release. It contains 203 communities from
132 datasets, spanning 1912-2022 with 42624 observation rows. A community is
a site with two or more species recorded by one study.

## Files

- `csv/`                         one CSV per relational table plus `master.csv`
- `parquet/`                     same tables as Apache Parquet
- `sqlite/vertetime.db`          single-file relational database
- `datapackage.json`             Frictionless Data Package manifest (root)
- `data_provenance.csv`          per-dataset primary references and DOIs
- `LICENSE.md`                   Creative Commons Attribution 4.0 International
- `CITATION.cff`                 machine-readable citation
- `CHECKSUMS.sha256`             one-line SHA-256 per file

## Citation

If you use VerteTIME in a publication, please cite the package and, for any
re-used dataset, the primary reference recorded in `data_provenance.csv`.

## Provenance and licensing

The series are independent re-curations from peer-reviewed primary literature
and grey literature. A dataset whose original file was not located has the value
`Source not located` in the column `source_licence`, and its `notes` state the
origin of the values. The compilation is the intellectual property of the
authors and has the licence CC-BY 4.0. The terms of each original study are in
the column `source_licence` of `data_provenance.csv`, and `LICENSE.md` lists the
datasets whose source sets a condition. The `notes` of `datasets` give the
origin of the values: a figure, a table or a data file of the source.

## Limitations and mitigations

The compilation is heterogeneous in `unit_class` (counts, breeding pairs,
densities, captures per unit of effort, indices); cross-series quantitative
comparisons must stratify by `unit_class`. The `notes` column of `datasets`
states the unit of each dataset. Coordinate precision varies and is recorded in
`coord_precision_km`. Class, order and family follow the GBIF backbone.
Internal NAs are not imputed.
