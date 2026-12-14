/*
# Customer Support & Ticket Management System - core schema

1. Overview
   Creates the database foundation for a two-role helpdesk application
   (customers file support tickets; admins manage every ticket).

2. New Tables
   - `profiles` — one row per user account.
     - `id` (uuid, matches auth.users id, primary key)
     - `email` (text, not null, unique)
     - `full_name` (text, not null)
     - `role` (text, not null: 'CUSTOMER' or 'ADMIN', default 'CUSTOMER')
     - `created_at` / `updated_at` (timestamps)
   - `tickets`
     - `id` (uuid, primary key)
     - `ticket_number` (integer, unique, auto-assigned from a counter sequence
       starting at 1001; displayed to users as TKT-<ticket_number>)
     - `user_id` (uuid, references profiles, the customer who created the ticket,
       defaults to the authenticated user)
     - `subject`, `description` (text, not null)
     - `category` (text, not null: Technical Issue, Login Problem, Payment Issue,
       Account Problem, Website Bug, Other)
     - `priority` (text, not null: Low, Medium, High, Critical, default 'Medium')
     - `status` (text, not null: Open, In Progress, Pending, Resolved, Closed,
       default 'Open')
     - `assigned_agent` (text, optional admin-entered agent name)
     - `created_at` / `updated_at` (timestamps)
   - `ticket_comments`
     - `id` (uuid, primary key)
     - `ticket_id` (uuid, references tickets, cascade delete)
     - `user_id` (uuid, references profiles, comment author, defaults to the
       authenticated user)
     - `body` (text, not null)
     - `is_internal` (boolean, default false — admin-only internal notes)
     - `created_at` (timestamp)

3. Security
   - RLS enabled on all three tables.
   - `profiles`: users read/update only their own row; admins may read all rows
     (needed for the customer list).
   - `tickets`: customers see/insert/update only their own tickets; admins see
     and manage every ticket. Customers may not delete tickets.
   - `ticket_comments`: anyone who can view a ticket can view its non-internal
     comments; internal notes are visible only to admins.
   - Explicit grants to `authenticated` (the app requires sign-in) and to
     `service_role`. Usage on the ticket number sequence is granted so inserts
     can auto-number tickets.
   - A helper `is_admin()` function (security definer, locked search_path)
     reads the caller's profile role without policy recursion.

4. Automation
   - Trigger `on_auth_user_created`: whenever a new user signs up, a matching
     `profiles` row is created automatically (role CUSTOMER).
   - Trigger `set_updated_at`: keeps `updated_at` fresh on profiles and tickets.
   - Trigger `assign_ticket_number`: assigns the next sequential ticket number
     on ticket insert, guaranteeing unique readable IDs like TKT-1001.

5. Notes
   - The `role` column is intentionally NOT editable by end users through the
     API (column-level grant restriction), so no customer can self-promote to
     admin. Role changes happen only server-side.
*/

-- === Ticket number counter (TKT-1001, TKT-1002, ...) ===
CREATE SEQUENCE IF NOT EXISTS public.ticket_number_seq START 1001;

-- === updated_at helper ===
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- === Tables ===
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL,
  role text NOT NULL DEFAULT 'CUSTOMER' CHECK (role IN ('CUSTOMER','ADMIN')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number integer NOT NULL DEFAULT nextval('public.ticket_number_seq') UNIQUE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject text NOT NULL,
  description text NOT NULL,
  category text NOT NULL CHECK (category IN ('Technical Issue','Login Problem','Payment Issue','Account Problem','Website Bug','Other')),
  priority text NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low','Medium','High','Critical')),
  status text NOT NULL DEFAULT 'Open' CHECK (status IN ('Open','In Progress','Pending','Resolved','Closed')),
  assigned_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ticket_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL,
  is_internal boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tickets_user_id_idx ON public.tickets (user_id);
CREATE INDEX IF NOT EXISTS tickets_status_idx ON public.tickets (status);
CREATE INDEX IF NOT EXISTS tickets_priority_idx ON public.tickets (priority);
CREATE INDEX IF NOT EXISTS tickets_category_idx ON public.tickets (category);
CREATE INDEX IF NOT EXISTS ticket_comments_ticket_id_idx ON public.ticket_comments (ticket_id);

GRANT USAGE ON SEQUENCE public.ticket_number_seq TO authenticated;

CREATE OR REPLACE FUNCTION public.assign_ticket_number()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.ticket_number IS NULL THEN
    NEW.ticket_number := nextval('public.ticket_number_seq');
  END IF;
  RETURN NEW;
END;
$$;

-- === Helper: is the current user an admin? (defined after profiles exists) ===
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- === Auto-create a profile on sign-up ===
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1)),
    'CUSTOMER'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- === Triggers for updated_at and ticket numbering ===
DROP TRIGGER IF EXISTS profiles_set_updated_at ON public.profiles;
CREATE TRIGGER profiles_set_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS tickets_set_updated_at ON public.tickets;
CREATE TRIGGER tickets_set_updated_at
BEFORE UPDATE ON public.tickets
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS tickets_assign_number ON public.tickets;
CREATE TRIGGER tickets_assign_number
BEFORE INSERT ON public.tickets
FOR EACH ROW EXECUTE FUNCTION public.assign_ticket_number();

-- === RLS ===
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_comments ENABLE ROW LEVEL SECURITY;

-- profiles policies
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- tickets policies
DROP POLICY IF EXISTS "Customers read own tickets, admins read all" ON public.tickets;
CREATE POLICY "Customers read own tickets, admins read all"
ON public.tickets FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Customers insert own tickets" ON public.tickets;
CREATE POLICY "Customers insert own tickets"
ON public.tickets FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Customers update own tickets, admins update all" ON public.tickets;
CREATE POLICY "Customers update own tickets, admins update all"
ON public.tickets FOR UPDATE
TO authenticated
USING (auth.uid() = user_id OR public.is_admin())
WITH CHECK (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Admins delete tickets" ON public.tickets;
CREATE POLICY "Admins delete tickets"
ON public.tickets FOR DELETE
TO authenticated
USING (public.is_admin());

-- ticket_comments policies
DROP POLICY IF EXISTS "Ticket participants read comments" ON public.ticket_comments;
CREATE POLICY "Ticket participants read comments"
ON public.ticket_comments FOR SELECT
TO authenticated
USING (
  (is_internal = false AND EXISTS (
    SELECT 1 FROM public.tickets t
    WHERE t.id = ticket_id AND (t.user_id = auth.uid() OR public.is_admin())
  ))
  OR (is_internal = true AND public.is_admin())
);

DROP POLICY IF EXISTS "Authenticated users insert comments on visible tickets" ON public.ticket_comments;
CREATE POLICY "Authenticated users insert comments on visible tickets"
ON public.ticket_comments FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.tickets t
    WHERE t.id = ticket_id AND (t.user_id = auth.uid() OR public.is_admin())
  )
  AND (is_internal = false OR public.is_admin())
);

DROP POLICY IF EXISTS "Comment authors update own comments" ON public.ticket_comments;
CREATE POLICY "Comment authors update own comments"
ON public.ticket_comments FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins delete comments" ON public.ticket_comments;
CREATE POLICY "Admins delete comments"
ON public.ticket_comments FOR DELETE
TO authenticated
USING (public.is_admin());

-- === Grants (column-restricted where users must not control fields) ===
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name) ON public.profiles TO authenticated;

GRANT SELECT (id, ticket_number, user_id, subject, description, category, priority, status, assigned_agent, created_at, updated_at) ON public.tickets TO authenticated;
GRANT INSERT (user_id, subject, description, category, priority) ON public.tickets TO authenticated;
GRANT UPDATE (subject, description, category, priority) ON public.tickets TO authenticated;
GRANT DELETE ON public.tickets TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ticket_comments TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tickets TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ticket_comments TO service_role;