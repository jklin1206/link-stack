---
name: Card field
summary: A card number, expiry and code in one row, with the brand.
find:
  - credit card input
  - card number field
  - payment details form
  - expiry and cvc
  - enter a card
  - checkout card
---

## Use it for

Someone types a card to pay.

## Don't use it for

The payment service gives its own secure field. Use that.

Instead: pay-screen

## Rules

- Hand the card straight to the payment service. Never store or log it.
- Check on send with checkCard, not while the person types.
- The problem sits at the field it is about.
- The browser can fill all three.
