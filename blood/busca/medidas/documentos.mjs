// Los documentos inventados con los que se mide el buscador: los de una casa cualquiera, en español y en inglés.
// Nada de aquí es de nadie. Se escribieron antes que el buscador, y las preguntas también (preguntas.mjs).
const M = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], n2 = (n) => String(n).padStart(2, '0'), eur = (n) => n.toFixed(2).replace('.', ',');
export const DOCS = {};
const pon = (nombre, t) => { DOCS[nombre] = t; };

// ── Escritos uno a uno ──
pon('Casa/Garantías/lavadora.txt', `FACTURA Y GARANTÍA
Electrodomésticos Ribera
Artículo: lavadora Norden WX-740, 8 kg
Fecha de compra: 14 de marzo de 2024
Precio: 429,00 euros

La garantía cubre tres años desde la fecha de compra, piezas y mano de obra.
Quedan fuera los daños por cal y por un mal uso.
Para pedir una reparación, llamar al 900 555 013 con el número de serie NW740-88213.`);
pon('win:Casa/Garantías/frigorifico.txt', `Electrodomésticos Ribera - Garantía
Artículo: frigorífico combi Polaris FC-300
Comprado el 2 de septiembre de 2022 por 689 €
Garantía de tres años. El motor tiene diez años de garantía.
Averías: 900 555 013`);
pon('Casa/Garantías/television.docx', `# Garantía de la televisión
Televisor Lumen 50 pulgadas, comprado el 25 de noviembre de 2023 en Imagen y Hogar.
La garantía comercial termina el 25 de noviembre de 2026.
El mando a distancia y la pantalla rota por un golpe no entran en la garantía.`);
pon('Casa/Garantías/caldera.html', `# Contrato de mantenimiento de la caldera
Caldera Termia Eco 24, instalada en octubre de 2021.
La revisión obligatoria se hace cada dos años y la próxima toca en octubre de 2025.
Cuota anual: 96 euros, con una visita y las piezas de menos de 30 euros incluidas.
Si la caldera pierde presión, abrir la llave de llenado hasta que marque 1,5 bares.`);
pon('Casa/manual lavavajillas.md', `# Lavavajillas Norden DW-12
## Códigos de error
- E15: hay agua en la base. Cierra el grifo y avisa al servicio técnico.
- E24: el desagüe está atascado. Limpia el filtro y mira que el tubo no esté doblado.
- E09: la resistencia no calienta.
## Limpieza
Hay que echar sal cuando se enciende la luz con una S, más o menos una vez al mes.`);
pon('Casa/manual horno.md', `# Horno Norden HB-60
## Limpieza por pirólisis
Saca las bandejas y las guías. Elige el programa P1 y espera dos horas. La puerta queda bloqueada hasta que baja de 200 grados.
## Cambiar la bombilla
Bombilla halógena G9 de 25 vatios que aguante 300 grados.`);
pon('Casa/contrato alquiler.docx', `# Contrato de arrendamiento de vivienda
Reunidos en Sevilla, a 1 de julio de 2023, don Ernesto Valdés Rico como arrendador y doña Marta Olmo Cid como arrendataria.
# Primera. Objeto
Se arrienda la vivienda de la calle Almendro, 14, 3.º B, con plaza de garaje número 27.
# Segunda. Duración
El contrato dura un año y se prorroga hasta un máximo de cinco. Quien no quiera seguir debe avisar con treinta días de antelación.
# Tercera. Renta
La renta es de 780 euros al mes, que se pagan entre el día 1 y el 5 por transferencia.
# Cuarta. Fianza
La arrendataria entrega una mensualidad de fianza, 780 euros, que se devolverá en el plazo de un mes desde la entrega de las llaves.
# Quinta. Animales
No se admiten animales sin permiso escrito del arrendador.`);
pon('Casa/inventario del piso.xlsx', `Habitación | Cosa | Estado | Valor
Salón | Sofá gris de tres plazas | bueno | 350
Salón | Mesa de roble | una pata coja | 120
Cocina | Microondas Lumen | bueno | 60
Dormitorio | Colchón de 150 | nuevo | 410
Trastero | Bicicleta plegable roja | sin frenos | 90`);
pon('Casa/pintura paredes.txt', `Colores que usamos al pintar (abril 2024)
Salón: blanco roto, referencia 0502-Y
Dormitorio: verde salvia, referencia S 3010-G30Y
Baño: pintura antihumedad blanca, dos manos
Sobró medio bote del verde y está en el trastero.`);
pon('Casa/presupuesto ventanas.odt', `# Presupuesto de ventanas
Cristalería Montalbán. Presupuesto número 2024-318, válido hasta el 30 de junio de 2024.
Concepto | Unidades | Importe
Ventana oscilobatiente de PVC 120 x 110 | 3 | 1.260,00
Puerta de balcón | 1 | 740,00
Retirada de las ventanas viejas | 1 | 150,00
Total con IVA | | 2.601,50
Se paga la mitad al firmar y la otra mitad al terminar. El plazo es de cinco semanas.`);
pon('Seguros/poliza hogar.docx', `# Póliza de seguro de hogar
Aseguradora Faro Mutua. Número de póliza HG-5520917. Tomadora: Marta Olmo Cid.
# Coberturas
Daños por agua: hasta 60.000 euros, con una franquicia de 150 euros.
Robo dentro de la vivienda: hasta 12.000 euros. Las joyas, hasta 2.000.
Rotura de cristales: incluida, también la vitrocerámica.
# Qué no cubre
No se cubren las humedades por falta de mantenimiento ni las goteras de la comunidad.
# Partes
Hay siete días para dar parte desde que se conoce el daño, en el teléfono 900 555 078.
Vencimiento: 15 de enero de cada año. Para no renovarla hay que avisar un mes antes.`);
pon('Seguros/poliza coche.docx', `# Seguro del automóvil
Aseguradora Faro Mutua. Póliza AU-7741205. Vehículo: Turia Zeta 1.2, matrícula 0000 BBB.
Modalidad: terceros ampliado, con lunas, robo e incendio.
Asistencia en carretera desde el kilómetro 0. Grúa: 900 555 079.
Conductor habitual: Marta Olmo Cid. Conductor ocasional: Tomás Olmo Cid.
Prima anual: 412,30 euros. Vence el 8 de mayo.`);
pon('Seguros/poliza viaje.html', `# Seguro de viaje Portugal
Del 3 al 12 de agosto de 2024, para dos personas.
Gastos médicos hasta 100.000 euros. Equipaje perdido: hasta 800 euros por maleta.
Si se cancela el viaje por enfermedad, devuelven los gastos hasta 1.500 euros, con un informe del médico.`);
pon('Seguros/dental.txt', `Seguro dental Sonríe
Cuota: 9,50 al mes
Incluye una limpieza al año y las radiografías.
Los empastes cuestan 35 euros y la endodoncia, 120.
Ortodoncia: 15 % de descuento.`);
pon('Coche/itv.txt', `ITV del Turia Zeta
Pasada el 21 de febrero de 2025 en la estación del polígono Las Norias.
Resultado: favorable, con un defecto leve: desgaste desigual de los neumáticos traseros.
Próxima inspección: antes del 21 de febrero de 2027.`);
pon('Coche/taller.csv', `Fecha | Kilómetros | Trabajo | Importe
2022-05-10 | 48200 | Cambio de aceite y filtros | 118,40
2023-03-02 | 61900 | Pastillas de freno delanteras | 143,00
2023-11-20 | 70350 | Batería nueva | 96,90
2024-06-14 | 79800 | Correa de distribución y bomba de agua | 465,00
2025-02-10 | 88100 | Dos neumáticos traseros | 152,00`);
pon('Coche/multa aparcamiento.txt', `Ayuntamiento de Sevilla. Sanción de tráfico.
Expediente 2024/88123. Matrícula 0000 BBB.
Hecho: estacionar en zona azul sin tique, el 9 de octubre de 2024 en la avenida del Olivar.
Importe: 60 euros. Con pago en veinte días naturales, 30 euros.
Se puede recurrir en un mes ante el órgano que firma.`);
pon('Salud/alergias.md', `# Alergias de la familia
- Marta: alérgica a la penicilina. Le salieron ronchas en 2011.
- Tomás: al polen del olivo. Toma ebastina en primavera.
- Lucía: intolerante a la lactosa, desde los seis años.`);
pon('utf16:Salud/vacunas lucia.txt', `Vacunas de Lucía
Tétanos: última dosis el 12 de junio de 2021, la siguiente a los 14 años
Papiloma: primera dosis el 4 de abril de 2024; segunda, el 9 de octubre de 2024
Varicela: puestas las dos
Pediatra: doctora Inés Carmona, centro de salud El Porvenir`);
pon('Salud/analisis sangre 2024.docx', `# Análisis de sangre
Laboratorio Vega. Paciente: Marta Olmo Cid. Fecha: 18 de enero de 2024.
Prueba | Resultado | Normal
Glucosa | 92 mg/dl | 70 a 100
Colesterol total | 221 mg/dl | menos de 200
Hierro | 41 µg/dl | 50 a 170
Vitamina D | 18 ng/ml | más de 30
Conviene repetir la analítica en seis meses por el hierro bajo.`);
pon('Salud/informe rodilla.odt', `# Informe de traumatología
Paciente: Tomás Olmo Cid. Consulta del 6 de mayo de 2024 con el doctor Pablo Sanchís.
Rotura parcial del menisco interno de la rodilla derecha, vista en la resonancia.
Tratamiento: diez sesiones de fisioterapia y no correr durante ocho semanas.
Revisión el 8 de julio de 2024. Si sigue el dolor, se valorará una artroscopia.`);
pon('Salud/gafas graduacion.txt', `Óptica Mirador, 3 de febrero de 2025
Marta. Ojo derecho -2,25. Ojo izquierdo -1,75 con 0,50 de astigmatismo.
Montura azul, cristales antirreflejantes: 189 euros
Lentillas: mensuales, curva 8,6`);
pon('Salud/pastillas abuela.docx', `# Medicinas de la abuela Rosario
Hora | Medicina | Para qué
Desayuno | Enalapril 10 mg | tensión
Comida | Metformina 850 mg | azúcar
Cena | Simvastatina 20 mg | colesterol
Al acostarse | Omeprazol 20 mg | estómago
No puede tomar ibuprofeno porque le sube la tensión.
En una urgencia, llamar a la doctora Beltrán: 955 010 044.`);
pon('Familia/telefonos importantes.txt', `Fontanero: Julián, 600 010 233 (viene también los sábados)
Electricista: Nuria Salas, 600 010 871
Cerrajero 24 horas: 955 010 900
Administrador de la finca: Gestiones Alcázar, 955 010 321
Vecina del 3.º A, tiene copia de las llaves: Pilar, 600 010 455`);
pon('Familia/testamento abuelo.docx', `# Copia simple del testamento
Otorgado por don Anselmo Olmo Vera ante la notaria doña Clara Mesa, en Carmona, el 11 de noviembre de 2009.
Lega a su nieta Marta el reloj de bolsillo y la casa del pueblo, en la calle Fuente, 8.
Deja a su esposa Rosario el usufructo de todos sus bienes mientras viva.
Nombra albacea a su hijo Andrés.`);
pon('Familia/arbol genealogico.md', `# Árbol de la familia
Anselmo Olmo Vera nació en Carmona en 1931 y se casó con Rosario Cid Luna en 1958.
Tuvieron tres hijos: Andrés, Carmen y Luis.
El bisabuelo Fermín emigró a Buenos Aires en 1912 en el vapor Infanta y volvió en 1920.`);
pon('Familia/cumpleaños.csv', `Nombre | Día | Idea de regalo
Rosario | 7 de enero | una manta
Lucía | 19 de agosto | patines del 37
Tomás | 2 de diciembre | entradas de concierto
Pilar | 30 de abril | flores`);
pon('Familia/receta croquetas abuela.txt', `Croquetas de la abuela
1 litro de leche entera, 100 gramos de mantequilla, 120 de harina, 200 de jamón, nuez moscada
Se rehoga el jamón, se tuesta la harina cinco minutos y se echa la leche caliente poco a poco.
La masa se deja en la nevera toda la noche.
Se fríen en aceite muy caliente, de cuatro en cuatro.`);
pon('Mascota/cartilla luna.txt', `Luna, perra mestiza, nacida en mayo de 2019
Microchip 941000099887766
Vacuna de la rabia: 11 de abril de 2024. Repetir en abril de 2025.
Desparasitar cada tres meses. Pesa 14 kilos.
Veterinario: Clínica Patas, 955 010 610`);
pon('Mascota/residencia canina.html', `# Residencia canina El Prado
Precio: 17 euros por noche, comida incluida. Desde la séptima noche, 15 euros.
Hay que llevar la cartilla con las vacunas al día y su manta.
Recogida de 9 a 13 h. Los domingos no se abre.`);
pon('Viajes/lisboa reserva.txt', `RESERVA CONFIRMADA
Hotel Miradouro, Rua das Flores 21, Lisboa
Entrada: 3 de agosto de 2024 a partir de las 15 h. Salida: 7 de agosto antes de las 11 h.
Localizador: LX48QT
Habitación doble con desayuno, 412 euros. Cancelación gratis hasta el 27 de julio.`);
pon('Viajes/oporto apartamento.txt', `Apartamento Ribeira, Oporto
Del 7 al 12 de agosto de 2024
Las llaves están en la caja del portal, y el código lo mandan el día antes por mensaje.
Total: 535 euros. Fianza de 200 euros que devuelven a los siete días.
Aparcamiento cerca: garaje Trindade, 14 euros al día.`);
pon('Viajes/maleta lista.md', `# Qué meter en la maleta
- tarjeta sanitaria europea
- cargador y adaptador
- botiquín: tiritas, paracetamol, crema solar
- bañadores y chanclas
La maleta de mano no puede pasar de 55 x 40 x 20 cm ni de 10 kilos.`);
pon('Viajes/pasaportes.txt', `Documentos de viaje
Pasaporte de Marta: caduca el 17 de septiembre de 2028
Pasaporte de Tomás: caduca el 5 de marzo de 2025, hay que pedir cita
DNI de Lucía: caduca el 22 de mayo de 2026`);
pon('Viajes/camino santiago.md', `# Camino de Santiago, etapas
Día 1: Sarria a Portomarín, 22 km. Dormimos en el albergue Ferramenteiro.
Día 2: Portomarín a Palas de Rei, 25 km. La más dura, con lluvia.
Día 3: Palas de Rei a Arzúa, 29 km. Pulpo en Melide.
Día 4: Arzúa a O Pedrouzo, 19 km.
Día 5: O Pedrouzo a Santiago, 20 km. Recogimos la compostela por la tarde.`);
pon('Estudios/titulo ingles.txt', `Certificado de inglés B2
Marta Olmo Cid. Examen del 15 de junio de 2019. Nota: 172 puntos.
Comprensión lectora 180, redacción 165, expresión oral 171.
El certificado no caduca.`);
pon('Estudios/matricula conservatorio.docx', `# Matrícula del conservatorio
Alumna: Lucía Olmo Prieto. Instrumento: viola. Curso 2024-2025, segundo de enseñanzas elementales.
Horario: lunes y miércoles de 17:30 a 19:00, aula 12.
Tasas: 186 euros, en dos pagos: octubre y febrero.
La audición de Navidad es el 18 de diciembre a las 18 h.`);
pon('Estudios/apuntes biologia.md', `# La célula
La mitocondria produce la energía de la célula en forma de ATP.
El núcleo guarda el ADN. Los ribosomas fabrican proteínas.
# La fotosíntesis
Las plantas toman dióxido de carbono y agua y, con la luz, hacen glucosa y sueltan oxígeno.
Ocurre en los cloroplastos.`);
pon('Estudios/apuntes historia.md', `# La Guerra de la Independencia
Empezó el 2 de mayo de 1808 y acabó en 1814.
La Constitución de Cádiz se aprobó el 19 de marzo de 1812 y la llamaron la Pepa.
# La Segunda República
Se proclamó el 14 de abril de 1931. Las mujeres votaron por primera vez en 1933.`);
pon('Trabajo/contrato laboral.docx', `# Contrato de trabajo indefinido
Empresa: Papelera Guadaíra, S. L. Trabajadora: Marta Olmo Cid. Puesto: administrativa.
Fecha de inicio: 3 de febrero de 2020.
Jornada de 37 horas y media a la semana, de lunes a viernes.
Salario bruto anual: 21.400 euros en catorce pagas.
Periodo de prueba: dos meses. Vacaciones: 23 días laborables al año.
Si la trabajadora se va, tiene que avisar con quince días.`);
pon('Trabajo/teletrabajo acuerdo.odt', `# Acuerdo de trabajo a distancia
Se trabajará desde casa los martes y los jueves.
La empresa paga 35 euros al mes por la luz e Internet y presta un ordenador portátil y una silla.
Cualquiera de las dos partes puede dejarlo sin efecto avisando con un mes.`);
pon('Trabajo/curriculum marta.docx', `# Marta Olmo Cid
Administrativa con diez años de experiencia en facturación y atención a clientes.
# Experiencia
Papelera Guadaíra, desde 2020. Facturas, cobros y archivo.
Gestoría Triana, de 2014 a 2020. Impuestos de autónomos y nóminas.
# Formación
Técnica superior en Administración y Finanzas, 2013. Inglés B2.
Carné de conducir B.`);
pon('Trabajo/reunion proveedores.md', `# Reunión con proveedores, 12 de marzo de 2025
Asisten: Marta, Rafael e Isabel.
- El cartón sube un 6 % desde mayo.
- Rafael pedirá otra oferta a Embalajes Duero antes del viernes.
- Se cambia el transportista: a partir de abril reparte Rutas del Sur.
Próxima reunión: 9 de abril a las 10.`);
pon('Impuestos/renta 2023.docx', `# Declaración de la renta 2023
Contribuyente: Marta Olmo Cid. Presentada el 22 de abril de 2024.
Resultado: a devolver 318,45 euros. El dinero llegó el 3 de junio de 2024.
Deducción por alquiler: 240 euros. Donativos: 60 euros a la protectora de animales.`);
pon('Impuestos/renta 2024.docx', `# Declaración de la renta 2024
Contribuyente: Marta Olmo Cid. Presentada el 29 de abril de 2025.
Resultado: a ingresar 74,10 euros. Se pagó de una vez el 30 de junio de 2025.
No hubo deducción por alquiler porque se pasaron los ingresos.`);
pon('Impuestos/ibi casa pueblo.txt', `Ayuntamiento de Carmona
Impuesto sobre bienes inmuebles 2024
Inmueble: calle Fuente, 8. Referencia catastral 0000001AA0000A0001AA
Cuota: 143,72 euros. Se paga del 1 de septiembre al 20 de noviembre.
Está domiciliado en la cuenta de Marta.`);
pon('Banco/hipoteca simulacion.xlsx', `Concepto | Valor
Precio del piso | 148000
Entrada | 29600
Préstamo | 118400
Años | 25
Interés fijo | 2,85 %
Cuota mensual | 552,30`);
pon('Banco/tarjeta condiciones.html', `# Condiciones de la tarjeta Clara
Sin comisión de mantenimiento el primer año. Después, 24 euros al año.
Sacar dinero en cajeros de otros bancos cuesta 1,50 euros.
Pagar fuera de la zona euro lleva un recargo del 2 %.
Para bloquearla por robo o pérdida: 900 555 200, las 24 horas.`);
pon('Vecinos/estatutos comunidad.docx', `# Normas de la comunidad Almendro 14
La piscina abre del 15 de junio al 15 de septiembre, de 11 a 21 horas.
No se puede hacer ruido entre las 23 y las 8 horas.
Las obras se avisan al presidente con una semana y solo se hacen de lunes a viernes de 9 a 18.
Los tendederos van siempre en el patio, nunca en la fachada.
El cuarto de bicicletas se abre con la misma llave que el portal.`);
pon('Vecinos/derrama ascensor.txt', `Aviso a los propietarios
Se aprueba una derrama de 540 euros por piso para cambiar el ascensor.
Se paga en seis recibos de 90 euros, de marzo a agosto de 2025.
Los bajos pagan la mitad.
La obra durará tres semanas y empieza el 5 de mayo.`);
pon('Ocio/libros leidos.csv', `Título | Autora o autor | Año en que lo leí | Nota
El faro del norte | Elvira Santos | 2022 | 8
Los relojes parados | Marcos Ibáñez | 2023 | 6
Cartas a nadie | Nuria Belmonte | 2023 | 9
La casa del olivar | Elvira Santos | 2024 | 7`);
pon('Ocio/huerto.md', `# El huerto de la terraza
Tomates: sembrar en semillero en febrero y trasplantar en abril.
Las lechugas se riegan cada dos días y no aguantan el sol de agosto.
Contra el pulgón: agua con jabón potásico, dos cucharadas por litro, al atardecer.
La hierbabuena va sola en su maceta porque lo invade todo.`);
pon('Ocio/punto jersey.txt', `Jersey de punto, talla M
Agujas del 4,5. Siete ovillos de lana merina color teja.
Montar 96 puntos y hacer 6 centímetros de elástico.
Para la sisa, cerrar 4 puntos a cada lado cuando mida 38 centímetros.`);
pon('Ocio/peliculas pendientes.txt', `Por ver:
- La última estación
- El verano de Irene (me la dijo Pilar)
- Norte, sur
Ya vistas: Tres tazas (floja)`);
pon('Notas/wifi e internet.txt', `Internet en casa
Compañía: Nube Fibra, 600 megas, 31,90 euros al mes
La permanencia acaba el 14 de octubre de 2025
Para reiniciar el router, diez segundos sin corriente
Averías: 1555`);
pon('Notas/ideas reforma cocina.md', `# Ideas para la cocina
Encimera de granito gris o de madera de haya.
Muebles hasta el techo. Fregadero de un seno, bajo la ventana.
Presupuesto máximo: 7.500 euros. Preguntar a Reformas Lince.`);
pon('Notas/ong voluntariado.txt', `Banco de alimentos
Turno: segundo sábado de cada mes, de 10 a 13
Nave 4 del polígono Las Norias
Preguntar por Remedios. Llevar guantes.`);

// ── En inglés ──
pon('English/lease flat bristol.docx', `# Tenancy agreement
Flat 6, 22 Harbour Lane, Bristol. Landlord: Mr Colin Ashby. Tenant: Marta Olmo.
The tenancy runs from 1 September 2012 to 31 August 2013.
Rent is 640 pounds a month, due on the first. The deposit of 740 pounds is held by the deposit scheme.
The tenant must give two months' notice in writing.
Smoking is not allowed inside the property.`);
pon('English/washing machine manual.md', `# Quick guide
## Descaling
Run an empty hot cycle with descaler every three months.
## Error codes
- F05: the pump filter is blocked. Drain the water and clean the filter.
- F08: the door is not closed properly.
## Warranty
The warranty lasts two years and does not cover worn door seals.`);
pon('English/job offer.txt', `Dear Marta,
We are pleased to offer you the position of office assistant at Pine & Co, starting on 10 September 2012.
Your salary will be 16,500 pounds a year, paid monthly.
You are entitled to 28 days of holiday, including bank holidays.
Please sign and return this letter by 31 August.`);
pon('English/bike insurance.html', `# Bicycle insurance
Your bike is covered against theft up to 900 pounds, as long as it was locked with an approved lock.
Accidental damage has an excess of 50 pounds.
To make a claim, send us the police reference within 14 days.`);
pon('English/book club notes.md', `# Book club
March: The Salt Road by Helen Marsh. Everyone liked it except Gavin.
April: Winter Letters. We meet at Priya's, bring something to eat.
May: vote between two short novels.`);
pon('English/banana bread.txt', `Banana bread
3 ripe bananas, 200 g flour, 100 g sugar, 2 eggs, 80 g melted butter
Bake at 170 degrees for 55 minutes. A skewer should come out clean.
Freezes well for up to three months.`);
pon('English/flight ba booking.txt', `Booking reference: QK7RZ2
Seville to London Gatwick, 14 December 2024, departs 11:25
Return 21 December 2024, departs 18:40
One cabin bag each, no checked luggage.
Online check-in opens 24 hours before departure.`);
pon('English/dentist letter.docx', `# Harbour Dental Practice
Your next check-up is due in March 2013.
You had a filling in the lower left molar on 9 October 2012.
Missed appointments are charged at 25 pounds.`);
pon('English/project handover.md', `# Handover notes: stationery catalogue
The price list lives in the shared folder under Catalogue and is updated every quarter.
Printing is done by Oakwood Press; they need the files ten working days ahead.
Ask Denise before changing any product codes.
Known issue: the index page loses the accents when exported.`);
pon('English/car hire.txt', `Car hire voucher
Pick up: Faro airport, 5 August 2024 at 10:00. Drop off: same place, 9 August.
Fuel policy: full to full.
The security deposit is 300 euros, blocked on a credit card. Debit cards are not accepted.`);

// ── Correos ──
pon('Correo/averia ascensor.eml', `De: Gestiones Alcázar <finca@ejemplo.test>
Para: marta@ejemplo.test
Asunto: Avería del ascensor
Fecha: Mon, 03 Feb 2025 09:12:00 +0100

Buenos días:

El ascensor estará parado hasta el jueves 6 de febrero porque falta una pieza.
Quien necesite ayuda con la compra puede llamar al portero.

Un saludo`);
pon('b64:Correo/colegio excursion.eml', `De: Colegio Los Naranjos <secretaria@ejemplo.test>
Para: marta@ejemplo.test
Asunto: Excursión al acuario
Fecha: Tue, 11 Mar 2025 13:40:00 +0100

Estimadas familias:

La excursión al acuario será el 28 de marzo. El autobús sale a las 8:45 y volvemos a las 17:00.
Cuesta 14 euros y hay que entregar la autorización firmada antes del día 20.
Traed un bocadillo y agua, que no hay comedor.`);
pon('Correo/pedido zapatillas.eml', `De: Tienda Zancada <pedidos@ejemplo.test>
Para: tomas@ejemplo.test
Asunto: Tu pedido 55231 está en camino
Fecha: Fri, 17 Jan 2025 18:02:00 +0100

Hola, Tomás:

Tus zapatillas de correr Vento, número 43, llegan el martes 21.
Si no te quedan bien, puedes devolverlas gratis en 30 días con la etiqueta que va en la caja.`);
pon('b64:Correo/cita notario.eml', `De: Notaría Mesa <citas@ejemplo.test>
Para: marta@ejemplo.test
Asunto: Cita para la herencia
Fecha: Wed, 20 Nov 2024 10:05:00 +0100

La esperamos el 2 de diciembre a las 12:30 en la calle Real, 3.
Traiga el certificado de defunción, el de últimas voluntades y los DNI de los tres hermanos.`);
pon('Correo/cumple lucia salon.eml', `De: Salón Globos <hola@ejemplo.test>
Para: marta@ejemplo.test
Asunto: Presupuesto fiesta infantil
Fecha: Mon, 01 Jul 2024 11:30:00 +0200

El salón para quince niños cuesta 165 euros, con merienda y monitora dos horas.
La tarta la podéis traer vosotros. Para reservar el 19 de agosto pedimos 40 euros de señal.`);
pon('Correo/landlord boiler.eml', `De: Colin Ashby <colin@ejemplo.test>
Para: marta@ejemplo.test
Asunto: Boiler repair
Fecha: Thu, 08 Nov 2012 17:20:00 +0000

Hi Marta,

The plumber can come on Tuesday between 9 and 11 to fix the boiler.
Meanwhile there is a small heater in the hall cupboard you can use.

Colin`);

// ── Papeles que se repiten: son los que despistan, porque se parecen mucho entre sí ──
for (let i = 0; i < 24; i++) { const a = 2023 + Math.floor(i / 12), m = i % 12, k = 140 + ((i * 37) % 110), t = k * 0.19 + 21.4; pon(`Facturas/Luz/luz ${a}-${n2(m + 1)}.${i % 3 ? 'txt' : 'html'}`, `# Factura de la luz de ${M[m]} de ${a}
Comercializadora Rayo Verde. Contrato 88-12093. Potencia contratada: 4,6 kW.
Consumo: ${k} kWh. Total a pagar: ${eur(t)} euros.
Se cargará en su cuenta el día ${5 + (i % 9)} de ${M[(m + 1) % 12]}.${i === 13 ? '\nEste mes incluye 32,10 euros de una regularización por una lectura mal hecha.' : ''}`); }
for (let i = 0; i < 12; i++) { const b = i % 6, k = 9 + ((i * 5) % 8); pon(`Facturas/Agua/agua ${2023 + Math.floor(i / 6)} bimestre ${b + 1}.txt`, `Aguas del Sur. Recibo del agua, ${M[b * 2]} y ${M[b * 2 + 1]} de ${2023 + Math.floor(i / 6)}
Consumo: ${k} metros cúbicos
Importe: ${eur(k * 1.9 + 8)} euros
Lectura del contador: ${1200 + i * 13}`); }
for (let i = 0; i < 24; i++) { const a = 2023 + Math.floor(i / 12), m = i % 12; pon(`Trabajo/Nóminas/nomina ${a} ${n2(m + 1)}.${i % 2 ? 'odt' : 'docx'}`, `# Nómina de ${M[m]} de ${a}
Papelera Guadaíra, S. L. Trabajadora: Marta Olmo Cid. Categoría: administrativa.
Concepto | Euros
Salario base | ${eur(1290 + (a - 2023) * 38)}
Plus de transporte | 64,00
${m === 5 || m === 11 ? 'Paga extra | 1.290,00\n' : ''}IRPF | -${eur(140 + i)}
Seguridad Social | -${eur(86 + i)}
Líquido a percibir | ${eur(1128 + i * 2 + (m === 5 || m === 11 ? 1050 : 0))}`); }
for (let i = 0; i < 12; i++) pon(`Banco/movimientos 2024-${n2(i + 1)}.csv`, `Fecha | Concepto | Importe
2024-${n2(i + 1)}-02 | Transferencia alquiler Ernesto Valdés | -780,00
2024-${n2(i + 1)}-05 | Supermercado La Cesta | -${eur(61 + i * 3.7)}
2024-${n2(i + 1)}-11 | ${['Gimnasio Fuerza', 'Farmacia Luna', 'Ferretería Tuerca'][i % 3]} | -${eur(19 + i)}
${i === 6 ? '2024-07-15 | Devolución recibo gimnasio cobrado dos veces | 25,00\n' : ''}${i === 9 ? '2024-10-28 | Pago multa Ayuntamiento | -30,00\n' : ''}2024-${n2(i + 1)}-28 | Nómina Papelera Guadaíra | ${eur(1152 + i * 2)}`);
const ACTAS = [['12 de enero de 2023', 'Se elige presidenta a Pilar Reina, del 3.º A.', 'Se pide presupuesto para pintar la escalera.'], ['20 de abril de 2023', 'Se aprueba pintar la escalera por 2.300 euros.', 'Quejas por el ruido del bar de abajo.'], ['14 de septiembre de 2023', 'Se cambia la empresa de limpieza: entra Brillo Hispalis.', 'La puerta del garaje se queda abierta y hay que ajustar el motor.'], ['18 de enero de 2024', 'Se sube la cuota de comunidad a 62 euros al mes.', 'Dos vecinos deben más de tres recibos.'], ['9 de mayo de 2024', 'Se contrata al socorrista de la piscina para el verano.', 'Se prohíben las pelotas en el patio.'], ['26 de septiembre de 2024', 'Se vota en contra de poner placas solares por nueve votos a cinco.', 'Se arreglará la gotera del tejado antes de las lluvias.'], ['16 de enero de 2025', 'Se aprueba cambiar el ascensor, con una derrama.', 'Se elige presidente a Joaquín Prado, del 1.º C.'], ['8 de mayo de 2025', 'Se instalará un punto de recarga para coches eléctricos en el garaje.', 'Se renueva el seguro del edificio.']];
ACTAS.forEach(([f, a, b], i) => pon(`Vecinos/Actas/acta ${i + 1}.docx`, `# Acta de la junta de propietarios
Comunidad Almendro 14. Junta del ${f}, a las 20 horas en el portal.
Asisten ${9 + i} propietarios. Se lee y se aprueba el acta anterior.
${a}
${b}
Sin más asuntos, se levanta la sesión a las 21:15.`));
const RECETAS = [['gazpacho', '1 kilo de tomates, medio pepino, un pimiento verde, un diente de ajo, pan, aceite y vinagre', 'Se tritura todo y se cuela. Se sirve muy frío.'], ['lentejas', '400 gramos de lentejas pardinas, chorizo, zanahoria, laurel y pimentón', 'Se cuecen 45 minutos a fuego lento. No hace falta remojarlas.'], ['tortilla de patatas', '6 huevos, 700 gramos de patatas y una cebolla', 'Las patatas se confitan veinte minutos en aceite suave antes de cuajar.'], ['arroz con leche', '1 litro de leche, 120 gramos de arroz, 100 de azúcar, canela y piel de limón', 'Se remueve una hora sin parar para que quede cremoso.'], ['paella', '400 gramos de arroz bomba, pollo, conejo, judía verde y garrofón', 'El caldo, el triple que el arroz. Diecisiete minutos y cinco de reposo.'], ['bizcocho de yogur', 'un yogur, tres huevos, tres medidas de harina, dos de azúcar y una de aceite', 'Horno a 180 grados, 35 minutos. No abrir la puerta antes de media hora.'], ['pan casero', '500 gramos de harina de fuerza, 325 de agua, 10 de sal y 5 de levadura', 'Dos levados de hora y media. Horno a 230 grados con un cuenco de agua.'], ['garbanzos con espinacas', '400 gramos de garbanzos cocidos, espinacas, comino, ajo y pan frito', 'El majado de pan y ajo es lo que lo espesa.'], ['pisto', 'calabacín, berenjena, pimientos, cebolla y tomate', 'Cada verdura se fríe aparte. Con un huevo encima está mejor.'], ['mermelada de naranja amarga', '2 kilos de naranjas amargas y 2 de azúcar', 'Las pepitas se atan en una gasa y sueltan la pectina. Llena ocho botes.'], ['salmorejo', '1 kilo de tomates, 200 gramos de pan de telera, 150 de aceite y ajo', 'Se bate hasta que esté muy fino. Encima, huevo duro y jamón.'], ['torrijas', 'pan del día anterior, leche con canela, huevos y miel', 'Se empapan bien, se pasan por huevo y se fríen. Aguantan tres días.']];
for (const [n, i, c] of RECETAS) pon(`Recetas/${n}.md`, `# ${n[0].toUpperCase()}${n.slice(1)}\nIngredientes: ${i}.\n${c}`);
const CIRCULARES = [['octubre de 2024', 'La reunión con la tutora de 4.º B es el 9 de octubre a las 17:00.', 'El menú del comedor cuesta 5,20 euros al día.'], ['noviembre de 2024', 'Han aparecido piojos en dos clases. Revisad las cabezas en casa.', 'Las fotos del curso se hacen el 14 de noviembre.'], ['diciembre de 2024', 'Las vacaciones van del 21 de diciembre al 7 de enero.', 'El festival de Navidad es el día 19 y hay que venir de blanco.'], ['enero de 2025', 'Las actividades de la tarde cambian: ajedrez pasa a los martes.', 'Se recogen abrigos perdidos en conserjería.'], ['febrero de 2025', 'La semana blanca es del 24 al 28 de febrero y no hay clase.', 'Taller de lectura con abuelos los viernes.'], ['marzo de 2025', 'El plazo para pedir plaza en el instituto acaba el 31 de marzo.', 'Hace falta una caja de zapatos para plástica.'], ['abril de 2025', 'La fiesta del libro es el 23 de abril. Cada niño trae uno para cambiar.', 'Se busca gente para la comisión de fiestas.'], ['mayo de 2025', 'El día del deporte es el 16 de mayo, en ropa de gimnasia.', 'El curso acaba el 20 de junio.']];
CIRCULARES.forEach(([m, a, b], i) => pon(`Colegio/circular ${n2(i + 1)}.${['docx', 'odt', 'html'][i % 3]}`, `# Circular de ${m}\nColegio Los Naranjos. A todas las familias.\n${a}\n${b}\nLa Dirección`));
const DIARIO = ['Llovió todo el día. Lucía aprendió a hacer punto con la abuela.', 'Fuimos a la playa de Bolonia y perdimos la sombrilla con el viento.', 'Me encontré con Amparo, la del instituto. Vive en Huelva y tiene gemelos.', 'Se inundó el trastero y tiramos dos cajas de revistas.', 'Primera clase de cerámica. La taza salió torcida pero me gusta.', 'Tomás corrió la carrera de San Silvestre en 52 minutos.', 'Cenamos en La Tasca de Benito: el mejor bacalao que he probado.', 'Luna se comió medio queso y tuvimos que ir a urgencias del veterinario.', 'Planté el limonero en la casa del pueblo.', 'La abuela contó que de joven cosía trajes de flamenca.', 'Vimos las perseidas tumbados en la azotea.', 'Me devolvieron el paraguas en objetos perdidos del metro.', 'Arreglé la persiana del dormitorio yo sola, con un tutorial.', 'Fuimos al concierto de Los Delgados y volvimos afónicos.'];
DIARIO.forEach((t, i) => pon(`Notas/Diario/${2023 + (i % 3)}-${n2((i * 5) % 12 + 1)}-${n2((i * 7) % 27 + 1)}.txt`, `${t}\nAcostarse pronto, que mañana se trabaja.`));
const ENWORK = [['January', 'We agreed to move the stock count to the last Friday of the month.', 'Denise is off until the 14th.'], ['February', 'The printer lease ends in June and nobody wants to renew it.', 'New coffee machine approved.'], ['March', 'Customer complaints dropped by a third after the packaging change.', 'Fire drill on the 12th.'], ['April', 'The Leeds order was delayed because of a paper shortage.', 'Parking permits need renewing.'], ['May', 'We will stop accepting cheques from July.', 'Gavin is covering reception.'], ['June', 'The summer party is on the 21st at the rowing club.', 'Please label food in the fridge.'], ['July', 'Our biggest customer, Morley Schools, asked for recycled paper only.', 'Air conditioning engineer visits on Monday.'], ['August', 'Overtime must be approved by Ruth beforehand.', 'The back door code changes every quarter.']];
ENWORK.forEach(([m, a, b]) => pon(`English/Minutes/team meeting ${m}.md`, `# Team meeting, ${m} 2013\nPresent: Marta, Denise, Gavin, Ruth.\n- ${a}\n- ${b}\nNext meeting in four weeks.`));
for (let i = 0; i < 12; i++) pon(`Correo/boletin ${n2(i + 1)}.eml`, `De: Biblioteca Municipal <boletin@ejemplo.test>
Para: marta@ejemplo.test
Asunto: Boletín de la biblioteca, ${M[i]}
Fecha: Mon, 0${1 + (i % 9)} Jan 2024 08:00:00 +0100

Este mes en la biblioteca: ${['cuentacuentos los sábados a las 12', 'taller de encuadernación', 'charla sobre aves del parque', 'mercadillo de libros usados a un euro', 'club de lectura con Elvira Santos', 'horario de verano: de 9 a 14', 'cine en el patio los jueves', 'cerramos del 5 al 20 por obras', 'curso de genealogía para principiantes', 'exposición de mapas antiguos', 'concurso de relatos: el plazo acaba el día 25', 'préstamo especial de Navidad: diez libros un mes'][i]}.
Puedes renovar los préstamos por teléfono o en el mostrador.`);
