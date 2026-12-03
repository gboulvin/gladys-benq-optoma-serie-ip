# BenQ / Optoma (série/IP)

Controle proyectores BenQ y Optoma desde la red local.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **BenQ / Optoma (série/IP)** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Active el control por red del proyector (o conecte un puente serie-Ethernet a su puerto RS-232) y abra la pestaña **Configuración**:

- **Marca**: Optoma o BenQ.
- **Dirección**: IP o nombre de host del proyector (o del puente).
- **Puerto TCP**: 23 para Optoma, normalmente 8000 en un puente serie BenQ.
- **ID del proyector Optoma**: el ID configurado en su menú (0 por defecto).
- **Intervalo de actualización**: frecuencia de lectura (mínimo 60 s).

Haga clic en **Probar la conexión** para comprobarlo. Todo queda en su red local: sin nube ni cuenta.

## Uso

Añada el dispositivo **proyector** desde la pestaña de descubrimiento. Tiene cuatro funciones: **Encendido** y **Imagen silenciada** (controlables), **Entrada** y **Horas de lámpara** (solo lectura). En espera, la mayoría de los modelos solo responden a la consulta de encendido y los demás valores conservan su último estado.

## Escenas y paneles

- **Disparadores**: _Proyector encendido o apagado_, _Entrada cambiada_ y _Proyector inaccesible_. Se disparan por lo que observa el sondeo (por ejemplo un cambio con el mando), nunca por un comando enviado por Gladys, así una escena no puede entrar en bucle.
- **Acciones**: _Encender o apagar el proyector_, _Elegir la entrada del proyector_ (HDMI 1, HDMI 2, VGA) y _Actualizar el estado del proyector_.
- **Widget**: _Proyector_ muestra el estado, la entrada y las horas de lámpara, con botones para encender/apagar y pasar a HDMI 1 o 2.

Los códigos de entrada pueden variar según el modelo: si una entrada no cambia, consulte el manual del protocolo de su modelo.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-benq-optoma-serie-ip/issues).
