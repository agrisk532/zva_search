# Zāļu meklētājs

Lapa meklē nosaukumu un aktīvo vielu Latvijas Zāļu reģistrā. Pieejamību (`stock_status`, `mah_status`) tā nolasa no [zr-prd-status.json](https://dati.zva.gov.lv/zalu-registrs/export/zr-prd-status.json). Nosaukumu, vielu, formu, devu un cenu pievieno no [HumanProducts.json](https://dati.zva.gov.lv/zalu-registrs/export/HumanProducts.json), jo statusa datnē to nav. Noklusējumā rāda zāles, kuru `stock_status` un reģistrācijas statuss ir 1.

## Palaišana

Projekta mapē:

```powershell
python server.py
```

Serveris lejupielādē abus eksportus, ja vietējās kopijas nav vai tā ir vecāka par 12 stundām, un atver lapu. Atveriet `http://127.0.0.1:8765/`.

## Šajā versijā nav

- ATĶ meklēšanas
- reģistrācijas numura meklēšanas
- ražotāja meklēšanas
- KZS koda kolonnas
