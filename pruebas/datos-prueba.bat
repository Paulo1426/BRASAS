@echo off
rem ###########################################################################
rem ##                                                                       ##
rem ##   DATOS DE PRUEBA  -  AQUI SE CAMBIAN LOS VALORES DE LAS PRUEBAS      ##
rem ##                                                                       ##
rem ##   Este archivo no se ejecuta solo: lo cargan 05, 06 y 08.             ##
rem ##   Cambie SOLO lo que esta despues del signo =  (sin espacios         ##
rem ##   alrededor del =). Use punto para decimales: 0.4 y no 0,4            ##
rem ##                                                                       ##
rem ###########################################################################


rem ===========================================================================
rem  [1] CUENTAS  (las crea el seed: paso 1 de 05-selenium-aceptacion.bat)
rem      Las usan: Selenium (05, 06) y JMeter (08)
rem ===========================================================================
set "JEFE_EMAIL=jefe.e2e@brasas.test"
set "JEFE_PASS=Clave123*"
set "EMP_EMAIL=empleado.e2e@brasas.test"
set "EMP_PASS=Clave123*"


rem ===========================================================================
rem  [2] DATOS SEMILLA  (insumo y producto base del local)
rem      !! Si cambia algo de este bloque, vuelva a correr el seed
rem         (paso 1 de 05-selenium-aceptacion.bat) antes de las pruebas.
rem ===========================================================================
rem  Insumo (carne, se mide en kg). Costo = precio por kg en pesos.
set "INSUMO_NOMBRE=Punta de anca (prueba)"
set "INSUMO_COSTO=30000"
rem  Producto que usa ese insumo. KG = cantidad de insumo por plato.
set "PRODUCTO_NOMBRE=Churrasco 400 g (prueba)"
set "PRODUCTO_PRECIO=45000"
set "PRODUCTO_KG=0.4"


rem ===========================================================================
rem  [3] PRUEBAS POR MODULO  (06-selenium-modulos.bat)
rem      Al nombre del producto y del empleado se les agrega un numero
rem      distinto en cada corrida para que no se repitan.
rem ===========================================================================
rem  MN-01..03  Producto nuevo del Menu (precio en pesos, kg de insumo)
rem             El costo (KG x INSUMO_COSTO) debe quedar por debajo del precio.
set "MOD_PRODUCTO_NOMBRE=Picanha 300 g"
set "MOD_PRODUCTO_PRECIO=52000"
set "MOD_PRODUCTO_KG=0.3"
rem  PD-01      Unidades del pedido. Total esperado = UNIDADES x PRODUCTO_PRECIO
set "MOD_PEDIDO_UNIDADES=3"
rem  EQ-02      Empleado que se registra con el codigo de invitacion
set "MOD_EMPLEADO_NOMBRE=Mesero Prueba"
set "MOD_EMPLEADO_CLAVE=Mesero456*"


rem ===========================================================================
rem  [4] JMETER  (08-jmeter.bat)
rem ===========================================================================
rem  Usuarios simultaneos, segundos para arrancarlos todos y repeticiones
set "JM_USUARIOS=20"
set "JM_RAMPA=10"
set "JM_REPETICIONES=20"
