# vertetime.github.io

This repository holds the site <https://vertetime.github.io>, the public atlas of VerteTIME 1.0.5 (2026-12-25). VerteTIME is a curated repository of time series of vertebrate communities: 203 communities from 132 studies, with 41,916 annual values of 769 species between 1912 and 2022.

<br>

## Contents

| Path | Content |
|---|---|
| `index.html`, `assets/` | The atlas |
| `study/` | One page for each dataset, with its original reference |
| `api/v1/` | Static interface: index, and one CSV and one JSON file for each dataset |
| `data/` | The release as CSV, Parquet and SQLite, with the description of the data package |
| `downloads/` | The R package `VerteTIME_1.0.5.tar.gz`, the CSV archive and the SHA-256 sums |

<br>

## R package

```r
install.packages("https://vertetime.github.io/downloads/VerteTIME_1.0.5.tar.gz",
                 repos = NULL, type = "source")
```

The documentation of the package, with the reference of each function and the articles, is at <https://robustecologies.github.io/VerteTIME/>.

<br>

## Changes

All files of this repository are made by the script `web/build.R` of the [R package](https://github.com/robustecologies/VerteTIME). Report an error in a value, a name or a reference in the [issues of that repository](https://github.com/robustecologies/VerteTIME/issues), because a change made here is lost at the next build.

<br>

## Limitations and mitigations

The datasets come from different methods, units and regions, with most of them from Europe and North America. Each series keeps the unit of its source, and the section "Limitations and mitigations" of the page About describes how the site treats units, gaps and coverage.

<br>

## Licences

The compilation has the licence CC BY 4.0 and the code has the licence GPL-3.0-or-later. The licence gives no right in the text and figures of the original studies, and it does not remove the condition that some sources set; the site lists the terms of each source. See `LICENSE.md`.
