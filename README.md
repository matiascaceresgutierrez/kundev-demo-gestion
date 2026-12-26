# KUNDEV — Demo de gestión empresarial

Prototipo frontend estático para demostración de ventas, inventario, caja e informes. Los registros son ficticios y se guardan localmente en cada navegador. No hay backend, sincronización entre usuarios, conexión a marketplaces ni generación de documentos tributarios.

## Ejecutar localmente
Desde el directorio del repositorio:
```bash
python -m http.server 8000
```
Abrir http://localhost:8000. También funciona con cualquier servidor estático.

## Funciones
- Inventario: alta, edición, movimientos, disponibilidad, reactivación y baja con historial.
- Ventas: registro presencial por vendedor o digital por canal, filtros y trazabilidad.
- Caja: registro de cobros y pagos efectivos.
- Reportes mensuales: PDF, CSV y Excel con gráficos, stock congelado, rentabilidad estimada y atribución comercial.

## Seguridad y siguientes pasos
El formulario de acceso es una simulación de cuatro cuentas de demostración; no proporciona seguridad real. No utilizar las contraseñas de prueba como credenciales reales. Para entornos de producción, integrar autenticación y autorización server-side, una base de datos compartida, controles de permisos y auditoría. Mantener el repositorio privado. No ingresar datos reales de clientes en este prototipo.
