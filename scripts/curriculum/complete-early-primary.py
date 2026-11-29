"""Reproducible original teaching drafts; no institutional accreditation or grades."""
import json
from pathlib import Path
root=Path(__file__).resolve().parents[2]
p=root/'backend/curriculum/early-primary-v1.json'
data=json.loads(p.read_text())
# Original scene regions, shared with native Flutter.
def ellipse(id,es,pt,x,y,rx,ry): return dict(id=id,name=es,pt=pt,shapes=[dict(kind='ellipse',x=x,y=y,rx=rx,ry=ry)])
def rect(id,es,pt,x,y,w,h): return dict(id=id,name=es,pt=pt,shapes=[dict(kind='rect',x=x,y=y,w=w,h=h)])
scenes={
 'garden':[ellipse('sun','Sol','Sol',340,45,25,25),rect('pot','Maceta','Vaso',160,225,70,55),ellipse('flower','Flor','Flor',190,120,38,38),rect('stem','Tallo','Caule',187,155,9,70),ellipse('leaf','Hoja','Folha',162,178,28,12),ellipse('leaf2','Otra hoja','Outra folha',216,195,28,12),ellipse('seed','Semilla','Semente',65,255,12,8),ellipse('water','Agua','Água',65,90,18,28),ellipse('butterfly','Mariposa','Borboleta',305,148,28,21)],
 'market':[rect('stand','Puesto','Banca',40,150,315,125),ellipse('apple1','Manzana uno','Maçã um',90,137,22,25),ellipse('apple2','Manzana dos','Maçã dois',145,137,22,25),ellipse('apple3','Manzana tres','Maçã três',200,137,22,25),ellipse('pear','Pera','Pera',265,137,20,28),rect('basket','Canasta','Cesta',95,225,95,50),rect('box','Caja','Caixa',230,215,80,60),ellipse('sun','Sol','Sol',330,45,24,24)],
 'classroom':[rect('board','Pizarra','Quadro',110,30,230,120),rect('book','Libro','Livro',60,185,85,55),rect('desk','Mesa','Mesa',155,205,185,30),rect('door','Puerta','Porta',15,30,65,125),ellipse('ball','Pelota','Bola',275,275,25,25),rect('pencil','Lápiz','Lápis',365,70,10,120),ellipse('clock','Reloj','Relógio',340,25,20,20)]}
(root/'backend/curriculum/primary-scenes-v1.json').write_text(json.dumps(scenes,ensure_ascii=False,indent=2)+'\n')
# Each group lists one explicit task per week. Concrete quantities are not scores.
math1=[
 [('patio','sun', 'Toca el sol de arriba.','Toque no sol em cima.'),('patio','plant','Toca la planta de abajo.','Toque na planta embaixo.'),('classroom','book','Toca el libro junto a la mesa.','Toque no livro perto da mesa.'),('garden','seed','Toca la semilla junto a la maceta.','Toque na semente perto do vaso.')],
 [('patio','tree','Toca el árbol más grande.','Toque na árvore maior.'),('market','apple1','Toca una manzana.','Toque em uma maçã.'),('classroom','pencil','Toca el objeto más delgado.','Toque no objeto mais fino.'),('garden','flower','Toca la flor más grande que la semilla.','Toque na flor maior que a semente.')],
 [1,2,3,5],[6,7,8,10],[(1,1,'+'),(2,1,'+'),(2,2,'+'),(3,2,'+')],[(3,1,'−'),(5,2,'−'),(6,3,'−'),(10,4,'−')],[11,12,15,20],
 [('classroom','ball','Toca el objeto que puede rodar.','Toque no objeto que pode rolar.'),('market','box','Toca la caja con caras planas.','Toque na caixa com faces planas.'),('classroom','desk','Toca la mesa más larga que el libro.','Toque na mesa mais comprida que o livro.'),('classroom','clock','Toca el reloj redondo.','Toque no relógio redondo.')]]
math2=[[10,20,30,40],[25,48,67,99],[(12,5,'+'),(23,14,'+'),(27,8,'+'),(36,17,'+')],[(18,6,'−'),(35,12,'−'),(42,7,'−'),(63,28,'−')],[(2,3,'×'),(3,4,'×'),(12,3,'÷'),(20,4,'÷')],[('classroom','desk','Toca la mesa: mediremos con pasos.','Toque na mesa: mediremos com passos.'),('classroom','clock','Toca el reloj: hablaremos de horas.','Toque no relógio: falaremos das horas.'),('market','basket','Toca la canasta: compararemos pesos.','Toque na cesta: compararemos pesos.'),('garden','water','Toca el agua: compararemos cantidades.','Toque na água: compararemos quantidades.')],[100,240,506,1000],[(25,13,'+'),(52,19,'−'),(4,5,'×'),(24,6,'÷')]]
# Language-local anchors: P maps to perro/pájaro in Spanish and pera/pássaro in Portuguese, never cachorro.
lang1=[
 [('patio','dog','Imita un perro y toca su dibujo.','Imite um cachorro e toque no desenho.'),('garden','water','Imita la lluvia y toca el agua.','Imite a chuva e toque na água.'),('patio','bird1','Imita un pájaro y toca su dibujo.','Imite um pássaro e toque no desenho.'),('garden','flower','Cuenta qué ves en el jardín.','Conte o que vê no jardim.')],
 [('patio','house','Di casa despacio: ca-sa.','Diga casa devagar: ca-sa.'),('market','pear','Di pera dando dos palmadas.','Diga pera batendo duas palmas.'),('patio','sun','Di sol. ¿Cuántas palmadas das?','Diga sol. Quantas palmas você bate?'),('market','apple1','Escucha manzana y pera. ¿Suenan igual?','Escute maçã e pera. Soam iguais?')],
 [('garden','water','A de agua: toca el agua.','A de água: toque na água.'),('patio','tree','Escucha árbol: empieza con A.','Escute árvore: começa com A.'),('classroom','book','Escucha una historia con E, I, O, U.','Escute uma história com E, I, O, U.'),('garden','seed','Di una palabra con la vocal que escuchas.','Diga uma palavra com a vogal que ouvir.')],
 [('market','pear','P de pera: toca la pera.','P de pera: toque na pera.'),('classroom','desk','M de mesa: toca la mesa.','M de mesa: toque na mesa.'),('patio','sun','S de sol: toca el sol.','S de sol: toque no sol.'),('classroom','book','L de libro: toca el libro.','L de livro: toque no livro.')],
 [('market','pear','Junta pe-ra y toca la pera.','Junte pe-ra e toque na pera.'),('classroom','desk','Junta me-sa y toca la mesa.','Junte me-sa e toque na mesa.'),('patio','house','Junta ca-sa y toca la casa.','Junte ca-sa e toque na casa.'),('classroom','ball','Escucha pelota: pe-lo-ta.','Escute bola: bo-la.')],
 [('patio','house','Escucha: el perro está junto a la casa.','Escute: o cachorro está perto da casa.'),('garden','flower','Escucha: la flor necesita agua.','Escute: a flor precisa de água.'),('market','pear','Escucha: Ana compra una pera.','Escute: Ana compra uma pera.'),('classroom','book','Escucha: Luis abre un libro.','Escute: Luís abre um livro.')],
 [('garden','seed','Primero sembramos. Toca la semilla.','Primeiro plantamos. Toque na semente.'),('garden','water','Después regamos. Toca el agua.','Depois regamos. Toque na água.'),('garden','flower','Al final crece una flor. Tócala.','No final cresce uma flor. Toque nela.'),('patio','dog','Cuenta lo que pasó con el perro.','Conte o que aconteceu com o cachorro.')],
 [('patio','house','Inventa quién vive en esta casa.','Imagine quem mora nesta casa.'),('market','basket','Cuenta una compra con inicio y final.','Conte uma compra com começo e fim.'),('garden','flower','Cuenta una historia sobre la flor.','Conte uma história sobre a flor.'),('classroom','book','Cuéntale tu historia al profesor.','Conte sua história ao professor.')]]
lang2=[
 [('patio','dog','Describe al personaje: el perro.','Descreva o personagem: o cachorro.'),('patio','house','Describe dónde sucede la historia.','Descreva onde acontece a história.'),('garden','water','Cuenta qué problema tiene una planta sin agua.','Conte o problema de uma planta sem água.'),('garden','flower','Explica cómo termina la historia.','Explique como termina a história.')],
 [('market','pear','Separa pera en sílabas.','Separe pera em sílabas.'),('garden','flower','Escucha flor. Repite su sonido inicial.','Escute flor. Repita o som inicial.'),('classroom','book','Lee libro con apoyo del profesor.','Leia livro com ajuda do professor.'),('classroom','ball','Escucha pelota y repite cada sílaba.','Escute bola e repita cada sílaba.')],
 [('garden','plant','Escucha planta: pla-n-ta.','Escute planta: plan-ta.'),('garden','flower','Compara flor con florecer.','Compare flor com florescer.'),('patio','tree','Escucha árbol sin quitar sonidos.','Escute árvore sem tirar sons.'),('classroom','book','Busca con el profesor una palabra con dos consonantes.','Busque com o professor uma palavra com duas consoantes.')],
 [('patio','dog','Di una frase completa sobre el perro.','Diga uma frase completa sobre o cachorro.'),('garden','flower','Di: la flor crece. ¿Quién crece?','Diga: a flor cresce. Quem cresce?'),('market','pear','Pregunta: ¿cuánto cuesta la pera?','Pergunte: quanto custa a pera?'),('classroom','book','Haz una pausa al terminar tu frase.','Faça uma pausa ao terminar sua frase.')],
 [('garden','seed','Escucha una historia. ¿Qué pasó primero?','Escute uma história. O que aconteceu primeiro?'),('garden','water','¿Por qué necesita agua la semilla?','Por que a semente precisa de água?'),('garden','flower','¿Qué cambiaría si no regamos?','O que mudaria se não regássemos?'),('classroom','book','Cuenta la idea principal de la historia.','Conte a ideia principal da história.')],
 [('market','basket','Pregunta cómo usar la canasta.','Pergunte como usar a cesta.'),('garden','water','Explica cómo cuidar una planta.','Explique como cuidar de uma planta.'),('patio','house','Explica cómo llegar a la casa.','Explique como chegar à casa.'),('classroom','book','Haz una pregunta sobre lo escuchado.','Faça uma pergunta sobre o que ouviu.')],
 [('classroom','pencil','Dicta una frase para escribir juntos.','Dite uma frase para escrevermos juntos.'),('patio','dog','Dicta el nombre de un personaje.','Dite o nome de um personagem.'),('garden','flower','Revisa con el profesor tu frase.','Revise sua frase com o professor.'),('classroom','book','Escucha tu texto y cambia una palabra.','Escute seu texto e mude uma palavra.')],
 [('patio','house','Cuenta una historia con tres momentos.','Conte uma história com três momentos.'),('garden','flower','Explica qué aprendió tu personaje.','Explique o que seu personagem aprendeu.'),('market','basket','Cuenta una historia a otra persona.','Conte uma história para outra pessoa.'),('classroom','book','Elige tu historia y cuéntala otra vez.','Escolha sua história e conte de novo.')]]
# Correct phonetic segmentation, not typographic spelling.
lang2[2][0]=('garden','plant','Escucha planta: plan-ta.','Escute planta: plan-ta.')
for path,spec in zip(data['paths'],[math1,lang1,math2,lang2]):
 for w in path['weeks']:
  i=w['week']-1; item=spec[i//4][i%4]; area=path['area']; ismath=area=='math'
  if isinstance(item,int) or (isinstance(item,tuple) and len(item)==3):
   if isinstance(item,int): answer=item; terms=[item]; symbol=''; prompt='Cuenta la colección. Elige cuántos hay.';pt='Conte a coleção. Escolha quantos há.'
   else:
    a,b,symbol=item; terms=[a,b]; answer={'+':a+b,'−':a-b,'×':a*b,'÷':a//b}[symbol]
    prompt={'+':'Junta los grupos. ¿Cuántos hay en total?','−':'Quita el segundo grupo. ¿Cuántos quedan?','×':'Forma grupos iguales. ¿Cuántos hay en total?','÷':'Reparte por igual. ¿Cuántos recibe cada grupo?'}[symbol]
    pt={'+':'Junte os grupos. Quantos há ao todo?','−':'Tire o segundo grupo. Quantos ficam?','×':'Forme grupos iguais. Quantos há ao todo?','÷':'Reparta igualmente. Quantos cada grupo recebe?'}[symbol]
   w['resource']='market' if i%2 else 'classroom'
   act=dict(id='explore',kind='count',targets=[],prompt=prompt,promptPt=pt,terms=terms,symbol=symbol,answer=answer,options=sorted(set([max(0,answer-1),answer,answer+1])))
   target='basket' if w['resource']=='market' else 'book'
  else:
   scene,target,prompt,pt=item
   if target=='plant' and scene=='garden': target='stem'
   w['resource']=scene
   # First-week deployed observations keep their original IDs.
   act=dict(id='explore',kind='select',targets=[target],prompt=prompt,promptPt=pt,terms=[],symbol='',answer=-1,options=[])
  w['titlePt']={'patio':'Nosso quintal','garden':'Nosso jardim','market':'Na feira','classroom':'Nossa sala'}[w['resource']]
  w['video']='numbers' if ismath else ('plant-story' if w['resource']=='garden' else 'sounds')
  w['model']='solids' if ismath and ((path['grade']==1 and i>=28) or (path['grade']==2 and 20<=i<24)) else ''
  w['activities']=[act,dict(id='paint',kind='paint',targets=[target],prompt='Elige colores y colorea el dibujo señalado.',promptPt='Escolha cores e pinte o desenho indicado.',terms=[],symbol='',answer=-1,options=[]),dict(id='tell',kind='oral',targets=[],prompt='Cuenta al profesor cómo lo hiciste.',promptPt='Conte ao professor como você fez.',terms=[],symbol='',answer=-1,options=[])]
 # Preserve already deployed first week observations and regression behavior.
 old=json.loads((root/'/tmp/nonexistent').read_text()) if False else None
original=json.loads(Path('/tmp/primary-before.json').read_text())
for new,old in zip(data['paths'],original['paths']):
 new['weeks'][0]['activities']=old['weeks'][0]['activities']
 for a in new['weeks'][0]['activities']:
  a.update(terms=[],symbol='',answer=-1,options=[])
# Fix first-week Portuguese P anchor if present, without imposing Spanish phonology.
for w in data['paths'][1]['weeks']:
 for a in w['activities']:
  if 'P de perro' in a['prompt']: a['promptPt']='P de pássaro: toque no pássaro.';a['targets']=['bird1']
data['revision']=2;data['reviewStatus']='draft-for-owner-review';data['progression']='practice-navigation-not-mastery'
p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
for name in ['early-primary-v1.json','primary-scenes-v1.json']:
 (root/'mobile/assets'/name).write_bytes((root/'backend/curriculum'/name).read_bytes())
