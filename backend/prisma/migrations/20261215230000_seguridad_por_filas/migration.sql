-- Supabase expone el esquema "public" por su API web. Con RLS activado y sin políticas,
-- esa API no puede leer ni escribir. El backend no se ve afectado: se conecta como
-- propietario de las tablas.
ALTER TABLE "usuarios" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "autores" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "libros" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "libros_autores" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "lectores" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "prestamos" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "_prisma_migrations" ENABLE ROW LEVEL SECURITY;
