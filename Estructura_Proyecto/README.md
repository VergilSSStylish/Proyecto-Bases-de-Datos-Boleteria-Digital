
# Instrucciones para levantar el servidor

1. Asegurarse de que la base de datos exista en MySQL Workbench.

2. Antes de instalar dependencias, asegurarse de que los archivos estén ubicados correctamente:

   → Dentro de `Estructura_Proyecto` deben encontrarse los archivos `.env`, `package.json` y `server.js`.

3. En el archivo `.env`, asegurarse de cambiar los valores de `DB_USER` y `DB_PASSWORD` por los configurados en MySQL.

4. Se debe añadir esta línea en el `.env`:

   ```dotenv
   JWT_SECRET=clave_secreta_del_proyecto
   ```

5. Todos los comandos siguientes deben ejecutarse desde la carpeta `Estructura_Proyecto`:

   ```bash
   cd Estructura_Proyecto
   npm init -y
   npm install express mysql2 dotenv cors
   node server.js
   ```
---

## Libreria qrcode

Se debe instalar la libreria qrcode para que corra y se generen los codigos qr, se debe instalar en la carpeta Estructura_Proyecto

```bash
npm install qrcode
```


---

## Nodemon (opcional)

Si desean no estar encendiendo y apagando el servidor, tienen que instalar nodemon.

Antes de esto deben verificar que el `package.json` esté en la carpeta `Estructura_Proyecto`.

Luego:

```bash
npm i nodemon -D
```

Y en el `package.json` deben añadir la siguiente línea al apartado de `scripts`:

```json
"dev": "cd backend && npx nodemon server.js"
```

Quedando así:

```json
"scripts": {
  "test": "echo \"Error: no test specified\" && exit 1",
  "dev": "cd backend && npx nodemon server.js"
},
```

Y luego, una vez ubicados en la terminal en `Estructura_Proyecto>`, colocan el comando:

```bash
npm run dev
```

y se reiniciará solo cada vez que haya un cambio.

---

## Hashing de contraseñas

Para el hashing de contraseña ejecutar:

```bash
npm.cmd install bcrypt
```

Sirve para proteger las contraseñas de los usuarios.

---

## Base de datos

En la base de datos ejecutar esto para que los usuarios tengan de contraseña `Prueba123` y poder probar el login:

```sql
USE proyecto_basededatos;

UPDATE Usuario
SET PasswordEncriptado = '$2b$10$8cKvl3ZeChTsQlF1eD5ifODRAg7lkqdZBd0obaJrDZl8wcWqczUxi'
WHERE Correo LIKE 'usuario%@ejemplo.test';
```

También hay un campo de `IDRol` que creo que se nos olvidó eliminar; no da registro si está en la BD. Entonces ejecutan:

```sql
ALTER TABLE Usuario
DROP COLUMN IDRol;

ejecutar en la base de datos los archivos de poblaciontemporaltickets, para poder visualizar los tickets despues de se hayan pagado.
```

29/11 por la mañana 
   Nuevo archivo sql para colocar las correcciones
   no queria pedirles que dropearan la database 

   
Agregué CRUD de categoria entonces tienen que cambiar el campo de nombre de categoria como UNIQUE para que no 
hayan nombres de categoriaa iguales 

```sql
ALTER TABLE categoriaeventos
ADD CONSTRAINT uq_nombre_categoria UNIQUE (Nombre);
```

Para poder eliminar un usuario se debe ejecutar esta DDL primero, sino, no funciona
```sql
USE Proyecto_basedeDatos;

ALTER TABLE Usuario ADD COLUMN Activo TINYINT(1) NOT NULL DEFAULT 1;
```

Ya se corrigió el problema del código de vestimenta y los acompañantes en la pantalla de detalle del evento para probar que funciona, editen un evento existente o creen uno nuevo 

TABLA PARA ESTABLECER LOS DESCUENTO PARA CADA EVENTO
```SQL
CREATE TABLE EventoxDescuento (
    IDEventoxDescuento INT AUTO_INCREMENT NOT NULL PRIMARY KEY,
    IDEvento INT NOT NULL,
    IDTipoDescuento INT NOT NULL,
    -- LLAVES FORANEAS
    CONSTRAINT fk_EventoxDescuento_Evento FOREIGN KEY (IDEvento) REFERENCES Evento(IDEvento),
    CONSTRAINT fk_EventoxDescuento_TipoDescuento FOREIGN KEY (IDTipoDescuento) REFERENCES TipoDescuento(IDTipoDescuento),
    -- RESTRICCIONES
    CONSTRAINT uq_Evento_TipoDescuento UNIQUE (IDEvento, IDTipoDescuento)
) ENGINE=InnoDB;
```

## Carga de imágenes de eventos

Se agregó la dependencia `multer` para permitir la carga y actualización de imágenes desde el panel de administración de eventos
Después de realizar el `git pull`, ejecutar el siguiente comando desde la carpeta donde se encuentra el `package.json` del backend:

`npm install`

En caso de que aparezca el error `Cannot find module 'multer'`, ejecutar:
`npm install multer`

Luego, reiniciar el servidor
Las imágenes se guardan directamente en `frontend/assets`. Los formatos permitidos son JPG, JPEG y PNG, con un tamaño máximo de 5 MB

## Instalar libreria para los números de teléfono
5/12
despues de hacer el pull ejecutar desde Estructura_Proyecto:
```bash
npm install intl-tel-input@29.5.13 libphonenumber-js@1.13.18
```
con ella los numeros se guardan con el codigo del pais y no admiten letras
