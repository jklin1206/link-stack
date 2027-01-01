---
name: verify-library
description: Check the home, search, one item of each level and dark mode on the library site.
---

Start the site with `npm start` (http://127.0.0.1:48796). The data is invented and lives in the page, so nothing is stored but the theme.

It walks through finding a part, using a flow, a block and a control, and the three views. `npm run e2e` covers every other part, each control by keyboard, phones and failures.

```link-browser
{"path":"","sideways":".menu, .part-board, .part-days","steps":[
  {"see":"Everything a work app needs"},
  {"hidden":"Queue screen"},
  {"click":"Approve many"},
  {"see":"Approves what is right in one press, and leaves the rest."},
  {"reload":true},
  {"see":"Approves what is right in one press, and leaves the rest."},
  {"back":true},
  {"see":"Everything a work app needs"},
  {"click":"Approve many"},
  {"click":"Code"},
  {"hidden":"Approve 3"},
  {"click":"For agents"},
  {"hidden":"Approve 3"},
  {"click":"Preview"},
  {"click":"Approve 3"},
  {"click":"Undo"},
  {"see":"Kestrel Supply"},
  {"fill":"Search the library","value":"date picker"},
  {"click":"Date field"},
  {"see":"Trucks leave every weekday."},
  {"fill":"Search the library","value":"suggested edits"},
  {"click":"Changes"},
  {"click":"Apply"},
  {"see":"3 applied"},
  {"fill":"Search the library","value":"kanban"},
  {"click":"Board"},
  {"click":"Move Loft windows"},
  {"click":"Quoted"},
  {"see":"Priya Raman","width":1280},
  {"fill":"Search the library","value":"some rows failed"},
  {"click":"Bulk result"},
  {"click":"Try 2 again"},
  {"see":"39 orders sent, 1 not"},
  {"fill":"Search the library","value":"errors in a form"},
  {"click":"Form problems"},
  {"click":"Add supplier"},
  {"see":"3 fields need a change"},
  {"fill":"Search the library","value":"pricing table"},
  {"click":"Plan cards"},
  {"click":"Choose Company"},
  {"see":"$900 a month for 12 people, from today. The rest of this month is taken off."},
  {"click":"Cancel"},
  {"fill":"Search the library","value":"markdown"},
  {"hidden":"Choose Company"},
  {"click":"Markdown"},
  {"click":"Write it again"},
  {"see":"What to do today"},
  {"fill":"Search the library","value":"toast"},
  {"click":"Toast"},
  {"click":"Send all"},
  {"see":"12 orders sent"},
  {"click":"Dark"},
  {"reload":true},
  {"see":"Light"},
  {"click":"Light"},
  {"see":"Dark"}
]}
```
