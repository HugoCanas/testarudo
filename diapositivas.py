# Escribe un PowerPoint que se puede editar: cada texto en su caja, en el mismo sitio que en la página. Lo llama defensa.mjs con las medidas por la entrada.
# python diapositivas.py SALIDA.pptx < medidas.json
import json, sys
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, MSO_AUTO_SIZE, PP_ALIGN
from pptx.util import Emu, Pt

PX = 9525  # una medida de la página, en las de PowerPoint: 1280 x 720 son sus 13,33 x 7,5 pulgadas
color = lambda c: RGBColor(*c)
m = json.load(sys.stdin.buffer)
p = Presentation()
p.slide_width, p.slide_height = Emu(1280 * PX), Emu(720 * PX)
p.core_properties.title, p.core_properties.author, p.core_properties.language = m['titulo'], '', 'es-ES'
for d in m['dias']:
    s = p.slides.add_slide(p.slide_layouts[5])  # «solo título»: el título de cada una es de verdad, y así sale en el esquema y lo leen los lectores de pantalla
    s.background.fill.solid()
    s.background.fill.fore_color.rgb = color(d['fondo'])
    for r in d['rayas']:
        x = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, *(Emu(round(v * PX)) for v in r['caja']))
        x.fill.solid(); x.fill.fore_color.rgb = color(r['color']); x.line.fill.background(); x.shadow.inherit = False
    for f in d['fotos']:
        x = s.shapes.add_picture(f['archivo'], *(Emu(round(v * PX)) for v in f['caja']))
        x.crop_left, x.crop_top, x.crop_right, x.crop_bottom = f['corte']
        x._element.nvPicPr.cNvPr.set('descr', f['dice'])
        if f['redondo']:
            x.auto_shape_type = MSO_SHAPE.ROUNDED_RECTANGLE
            guia = x._element.spPr.prstGeom.get_or_add_avLst()._add_gd()
            guia.name, guia.fmla = 'adj', f"val {round(f['redondo'] / min(f['caja'][2:]) * 100000)}"
    for i, t in enumerate(d['textos']):
        caja = [Emu(round(v * PX)) for v in t['caja']]
        if t['titulo']:
            x = s.shapes.title
            x.left, x.top, x.width, x.height = caja
        else:
            x = s.shapes.add_textbox(*caja)
        marco = x.text_frame
        marco.word_wrap, marco.auto_size, marco.vertical_anchor = True, MSO_AUTO_SIZE.NONE, MSO_ANCHOR.TOP
        marco.margin_left = marco.margin_top = marco.margin_right = marco.margin_bottom = 0
        q = marco.paragraphs[0]
        q.alignment, q.line_spacing = {'center': PP_ALIGN.CENTER, 'right': PP_ALIGN.RIGHT}.get(t['lado'], PP_ALIGN.LEFT), Pt(t['alto'] * 0.75)
        for c in t['trozos']:
            for k, linea in enumerate(c['texto'].split('\v')):
                if k:
                    q.add_line_break()
                u = q.add_run()
                u.text = linea
                u.font.size, u.font.name, u.font.bold, u.font.color.rgb = Pt(c['letra'] * 0.75), c['fuente'], c['negrita'], color(c['color'])
    if not any(t['titulo'] for t in d['textos']):
        s.shapes.title._element.getparent().remove(s.shapes.title._element)
    s.notes_slide.notes_text_frame.text = d['notas']
p.save(sys.argv[1])
print(len(m['dias']))
