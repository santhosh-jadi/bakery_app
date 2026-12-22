# SHIVAM BAKERY — Official WhatsApp Business Cloud API Setup

Only the official Meta WhatsApp Business Cloud API is supported (no unofficial automation).

1. Create a Meta Developer app and add the **WhatsApp** product.
2. Copy your **Phone Number ID** and permanent **System User Access Token**.
3. Set in server `.env`:
   - `WHATSAPP_PHONE_NUMBER_ID`
   - `WHATSAPP_ACCESS_TOKEN`
   - `WHATSAPP_VERIFY_TOKEN`
4. Approve message templates for order confirmations and delivery updates before production sends.
