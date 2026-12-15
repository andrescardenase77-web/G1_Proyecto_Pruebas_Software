// Variables de entorno para las pruebas: nunca se conecta a una base de datos real
process.env.JWT_SECRETO = 'secreto-solo-para-pruebas';
process.env.DATABASE_URL = 'postgresql://sin-conexion:sin-conexion@localhost:1/pruebas';
