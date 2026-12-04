# Kompensējamo zāļu meklētājs

Lapa meklē nosaukumu un aktīvo vielu failā `zr-search-export.csv`. Noklusējumā rāda zāles, kuru `stock_status` un `med_status` ir 1.

## Palaišana

Projekta mapē:

```powershell
python -m http.server 8765
```

Atveriet `http://127.0.0.1:8765/`.

## Šajā versijā nav

- ATĶ meklēšanas
- reģistrācijas numura meklēšanas
- ražotāja meklēšanas
- KZS koda kolonnas
- datu atjaunošanas no Zāļu valsts aģentūras
