# SHIVAM BAKERY — Admin Bootstrap Guide

Never expose a public admin registration page. To provision the first production **ADMIN** account in Supabase:

1. Create the user in **Supabase Auth → Users**.
2. Promote that user safely in the SQL Editor using the service-role context:
   ```sql
   UPDATE public.profiles
   SET role = 'admin', is_active = TRUE
   WHERE email = 'your-admin-email@domain.com';
   ```
3. Owner and Delivery accounts should be created similarly or approved by an authenticated Admin through `/admin/users`.
