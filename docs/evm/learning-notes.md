# Notas de aprendizaje EVM

> **Generado por IA.** Lo escribió Claude (Opus 5.5) el 2026-12-15, en la sesión de aprendizaje de EVM, como respuesta a los prompts del candidato. No es redacción del candidato. Lo que es convención propia y no estándar PMI está marcado como **(convención, no PMI)**.

## 1. Qué es EVM y qué pregunta responde cada indicador

**Analogía.** Vas en carro de Bogotá a Medellín. Tienes un plan: a las 3 p. m. deberías ir por Honda, y el viaje completo debería costar un tanque de gasolina.

Mirar solo el medidor de gasolina no dice nada. Medio tanque gastado es bueno si vas a mitad de camino y malo si apenas vas por un cuarto. Mirar solo el GPS tampoco basta: estar en La Dorada no dice si vas tarde si no sabes dónde planeabas estar.

EVM cruza tres datos: dónde deberías estar (plan), dónde estás (avance) y cuánto has gastado (costo). Con ellos responde dos preguntas: ¿voy a tiempo? y ¿estoy rindiendo la gasolina?

La clave es el **EV**. Expresa el avance en dinero, valorado al precio del presupuesto. Así el avance queda en las mismas unidades que el plan (PV) y que el gasto (AC), y se puede comparar con los dos.

**Ejemplo numérico.** Es el del enunciado: se gastó el 60 % del presupuesto y se completó el 40 % del trabajo. Hay que pintar 10 apartamentos por 10 M, a 1 M cada uno. A la fecha, el plan decía que debían ir 5. Van 4 y se han pagado 6 M.

| Indicador | Pregunta que responde | Valor |
|---|---|---|
| PV | ¿Cuánto trabajo, en dinero, debería estar hecho hoy según el plan? | 5 M |
| EV | ¿Cuánto vale, a precio de presupuesto, el trabajo realmente hecho? | 4 M |
| AC | ¿Cuánto he gastado de verdad? | 6 M |
| CV = EV − AC | ¿Gané o perdí plata frente a lo que valía lo hecho? | −2 M |
| SV = EV − PV | ¿Cuánto trabajo, medido en plata, voy adelantado o atrasado? | −1 M |
| CPI = EV / AC | ¿Cuánto trabajo recibo por cada peso gastado? | 0.67 |
| SPI = EV / PV | ¿A qué fracción del ritmo planeado avanzo? | 0.80 |
| EAC = BAC / CPI | Si sigo rindiendo así, ¿cuánto costará todo? | 15 M |
| VAC = BAC − EAC | ¿Cuánto me pasaré (−) o me sobrará (+) al final? | −5 M |

Por separado, "6 M gastados de 10 M" suena a "voy al 60 %". Cruzado con el avance, el dato cambia: cada peso rinde 67 centavos de trabajo, y a ese ritmo el proyecto costará 50 % más de lo presupuestado.

**Dos detalles del estándar:**

- El SV se mide en dinero, no en días. "−1 M" significa "un apartamento de atraso".
- El SPI siempre termina en 1 al cerrar el proyecto, aunque se haya terminado tarde, porque al final EV = PV = BAC. Es una limitación conocida de EVM. La extensión *Earned Schedule* existe para corregirla, pero no hace parte del enunciado.

## 2. Consolidación por proyecto: sumas, no promedios

**Estándar PMI:** PV, EV y AC son montos de dinero, así que se pueden sumar. A nivel de proyecto se suman, y los índices se calculan sobre las sumas: CPI = ΣEV / ΣAC y SPI = ΣEV / ΣPV. Claude no tenía a mano la cita exacta del *Practice Standard for EVM*.

**Contraejemplo:**

| | BAC | EV | AC | CPI |
|---|---|---|---|---|
| X | 1000 | 100 | 50 | 2.0 |
| Y | 100000 | 50000 | 100000 | 0.5 |

- Promedio simple: (2.0 + 0.5) / 2 = **1.25**, que se leería como "bajo presupuesto".
- Sumas: 50100 / 100050 = **0.50**, que se lee como "sobre presupuesto".

El promedio llega a la conclusión contraria. Además contradice al CV consolidado (ΣCV = −49950). Con sumas, el signo del CV y el lado de 1 en que cae el CPI siempre coinciden.

El promedio simple le da el mismo peso a una actividad de 1000 que a una de 100000. Calcular sobre las sumas equivale a un promedio de los CPI ponderado por AC: Σ(CPIᵢ · ACᵢ) / ΣAC = ΣEV / ΣAC.

La consolidación del EAC tiene una sutileza adicional: ΣBAC / CPI del proyecto no da lo mismo que la suma de los EAC por actividad. Está explicada en [reference-case.md](reference-case.md#dos-formas-de-consolidar-el-eac).

## 3. Casos borde en el dominio

CV y SV son restas y nunca se rompen. Los que se rompen son los cocientes (CPI y SPI) y el EAC, que depende del CPI.

- **AC = 0.**
  - Con EV = 0, la actividad no ha empezado y no hay evidencia sobre su eficiencia. El CPI no es 0 ni 1: todavía no existe.
  - Con EV > 0, hay trabajo hecho sin costo registrado. Casi siempre es un rezago en el registro (facturas que no han llegado) o trabajo interno que no se imputó. La fórmula daría CPI infinito y EAC = 0, y los dos mienten.
- **PV = 0.** El plan dice que a la fecha de corte no debía haberse hecho nada, porque la actividad empieza después.
  - Con EV = 0, va a tiempo de forma trivial.
  - Con EV > 0, empezó antes de lo planeado y va adelantada, pero el SPI sería infinito.
- **EV = 0 con AC > 0.** Se gastó dinero y no hay avance reconocido.
  - CPI = 0 está bien definido y dice la verdad: cada peso gastado ha producido 0 de valor.
  - EAC sería infinito ("nunca terminarás") y no sirve como número.
  - Puede ser una alarma real o el efecto de gastos iniciales: compras, licencias o la movilización de un equipo antes de que haya avance medible.
- **Avance real 0.** Implica EV = 0.
  - Con PV > 0, SPI = 0: debía haber avance y no lo hay. Es un atraso total.
  - Con PV = 0, la actividad no ha empezado y tampoco debía haberlo hecho.
  - El lado del costo es el caso anterior.
- **Proyecto sin actividades.** Es un proyecto creado pero no planificado, así que no hay nada que medir. Todas las sumas dan 0 y todos los índices dan 0/0. Mostrar 0 se leería como "desastre" y mostrar 1 como "perfecto". El significado real es "sin datos".
- **Índice exactamente igual a 1.** Se cumple el plan con exactitud. El enunciado solo define qué significa > 1 y < 1, así que falta un tercer estado ("en presupuesto" / "a tiempo").
  - **(convención, no PMI):** muchas organizaciones usan una banda de tolerancia (por ejemplo, 0.95–1.05 como "en línea", o semáforos). El PMI no fija esos umbrales.

## 4. El supuesto de EAC = BAC / CPI

La fórmula supone que **todo el trabajo restante se hará con la misma eficiencia de costo acumulada hasta hoy**. Reescrita, se ve mejor: BAC / CPI = AC + (BAC − EV) / CPI, es decir, lo gastado más lo que falta ajustado por el rendimiento actual.

**Cuándo engaña:** cuando la ineficiencia pasada no se va a repetir. Ejemplo:

- BAC = 100. Al 10 % de avance, EV = 10 y AC = 20, porque se pagó de entrada una licencia de 10 que no se repite.
- La fórmula da CPI = 0.5 y EAC = **200**.
- Si el resto se ejecuta a costo normal, lo realista es 20 + 90 = **110**.

También engaña en otras situaciones:

- Al inicio del proyecto, cuando el CPI se basa en muy poco avance y es volátil.
- Después de una acción correctiva, como cambiar el equipo o renegociar con un proveedor.
- Cuando el CPI es casi 0, porque el EAC se dispara.

**Estándar PMI:** el PMI reconoce varias fórmulas de EAC. AC + (BAC − EV) se usa para variaciones atípicas. AC + (BAC − EV) / (CPI × SPI) se usa cuando el atraso también presiona el costo. AC + ETC usa una estimación de abajo hacia arriba. El enunciado eligió solo BAC / CPI.
