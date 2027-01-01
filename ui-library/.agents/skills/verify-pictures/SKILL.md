---
name: verify-pictures
description: Check the gallery on the library site, from filter and search to a picture large and back.
---

Start the site with `npm start` (http://127.0.0.1:48796). The data is invented and lives in the page. `verify-library` covers the rest of the site, and `npm run e2e` the zoom.

```link-browser
{"path":"#card-grid","sideways":".menu, .part-strip, .part-days","steps":[
  {"see":"Oat loaf"},
  {"click":"Cakes"},
  {"hidden":"Oat loaf"},
  {"click":"Lemon slice"},
  {"click":"Previous"},
  {"click":"Close"},
  {"fill":"Search the bakery","value":"zzz"},
  {"see":"Nothing matches"},
  {"click":"Show all"},
  {"see":"Oat loaf"},
  {"fill":"Search the library","value":"date picker"},
  {"click":"Date field"},
  {"see":"Trucks leave every weekday."},
  {"reload":true},
  {"see":"Trucks leave every weekday."},
  {"back":true},
  {"see":"Everything a work app needs"}
]}
```
