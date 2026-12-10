"""Turns seo/keywords_raw.json (real Google autocomplete phrases from keyword_research.py) into the 1,000 phrases
most worth targeting, grouped by what the searcher wants, and writes seo/Evans-1000-keywords.pdf and .csv.
Run: python seo/make_keyword_pdf.py"""
import csv, json, os, re
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'keywords_raw.json')
PDF = os.path.join(HERE, 'Evans-1000-keywords.pdf')
CSV = os.path.join(HERE, 'Evans-1000-keywords.csv')
TOTAL = 1000

# groups in the order Google Trends ranked their main terms (past 12 months, worldwide), with how many phrases each gets
ORDER = [
    ('AI and automation', 190), ('Websites', 170), ('Web apps and systems', 150), ('Hire a developer', 110),
    ('Mobile and desktop apps', 80), ('Online stores and payments', 60), ('Tools and integrations', 70),
    ('Games', 50), ('By location', 60), ('Questions people ask', 60),
]
# places outside the markets Evans targets (US, UAE, Kuwait, Saudi, UK, Nigeria and nearby)
OFF_MARKET = re.compile(r'\b(india|indian|pakistan|bangalore|bengaluru|pune|chennai|hyderabad|delhi|noida|mumbai|kolkata|ahmedabad|gurgaon|jaipur|kochi|lahore|karachi|islamabad|bangladesh|dhaka|philippines|manila|cebu|sri lanka|nepal|vietnam|indonesia|ukraine|kerala|surat|coimbatore|indore|chandigarh|mohali|lucknow|vadodara|nagpur|bhubaneswar|thane|kolhapur|malaysia)\b', re.I)
WEAK = re.compile(r'\b(free|template|templates|examples|example|ideas|reddit|quora|wikipedia|meaning|jobs?|salary|course|internship|logo|png|svg|wordpress theme|figma|canva|wix login|tutorial)\b', re.I)


# people learning, selling a business, or looking for something that is not software
LEARNER = re.compile(r'\b(books?|from scratch|what is|what are|definition|qualifications?|for sale|cars?|trucks?|signs?|kits?|covers?|stickers?|shirts?|furniture|tattoo|price list|robot|roblox|ppt|claude code|motorcycles?|developer account|development tools|development software|game engine|unity download|quits?|warning|conference|forums?|training|news|layoffs?|for google|certificate|bootcamp|community)\b', re.I)
# a phrase has to be about building software or hiring someone to: one of these must be in it
MUST = re.compile(r'(develop|website|\bweb\b|\bapps?\b|application|software|build|design|program|coder|coding|\bai\b|automat|chatbot|\bbots?\b|agent|n8n|zapier|make\.com|system|portal|dashboard|\bcrm\b|\berp\b|booking|e-?commerce|online store|shopify|woocommerce|\bgames?\b|saas|\bmvp\b|integration|\bapi\b|extension|freelanc|\bhire\b|hiring|platform|\btools?\b|landing page|plugin|wordpress|webflow|bubble|airtable|stripe|paystack|flutterwave|checkout|payment|subscription|scrap|\bseo\b|\bgpt\b|\bllm|openai|whatsapp|qr code|projection|presentation software|marketplace|\blms\b|management software|developer|programmer|engineer)', re.I)


def words(k):
    return frozenset(re.findall(r'[a-z0-9.]+', k))


def kind(k):
    if re.match(r'^(how|what|where|who|why|can|is|should|which|do|does)\b', k):
        return 'Question'
    return 'Word' if len(k.split()) <= 2 else 'Phrase'


def pick():
    data = json.load(open(RAW, encoding='utf-8'))['rows']
    by_group = {g: [] for g, _ in ORDER}
    seen = set()
    for k, v in data.items():
        k = re.sub(r'\s+', ' ', k).strip()
        if not k or len(k) > 70 or len(k.split()) > 10 or OFF_MARKET.search(k) or WEAK.search(k) or LEARNER.search(k) or not MUST.search(k):
            continue
        w = words(k)
        if w in seen:
            continue
        seen.add(w)
        by_group.setdefault(v['group'], []).append((k, v['seed']))
    chosen, spare = [], []
    for g, n in ORDER:
        items = by_group.get(g, [])
        chosen += [(g, k, s) for k, s in items[:n]]
        spare += [(g, k, s) for k, s in items[n:]]
    # a group with too few phrases hands its share to the others, in Trends order
    for item in spare:
        if len(chosen) >= TOTAL:
            break
        chosen.append(item)
    order = {g: i for i, (g, _) in enumerate(ORDER)}
    chosen.sort(key=lambda r: order.get(r[0], 99))
    return chosen[:TOTAL], {g: len(by_group.get(g, [])) for g, _ in ORDER}, len(data)


def build(rows, avail, raw_count):
    ss = getSampleStyleSheet()
    H1 = ParagraphStyle('H1', parent=ss['Title'], fontName='Helvetica-Bold', fontSize=26, leading=30, textColor=colors.HexColor('#1b1714'), alignment=0)
    H2 = ParagraphStyle('H2', parent=ss['Heading2'], fontName='Helvetica-Bold', fontSize=15, leading=19, textColor=colors.HexColor('#d1272f'), spaceBefore=6)
    P = ParagraphStyle('P', parent=ss['BodyText'], fontName='Helvetica', fontSize=10, leading=14.5, textColor=colors.HexColor('#3b352f'))
    S = ParagraphStyle('S', parent=P, fontSize=8.5, leading=11, textColor=colors.HexColor('#7b7269'))
    C = ParagraphStyle('C', parent=P, fontSize=8.6, leading=10.4)

    def foot(canvas, doc):
        canvas.saveState(); canvas.setFont('Helvetica', 8); canvas.setFillColor(colors.HexColor('#7b7269'))
        canvas.drawString(18 * mm, 10 * mm, '1,000 search phrases for Evans Ademilua, Large Technologies')
        canvas.drawRightString(A4[0] - 18 * mm, 10 * mm, 'Page %d' % doc.page); canvas.restoreState()

    story = [Paragraph('1,000 searches your clients type', H1), Spacer(1, 6),
             Paragraph('What people type into Google when they need someone to build a website, an app, an AI engine, an automation, a game or a tool for their business.', P), Spacer(1, 10),
             Paragraph('How this list was made', H2),
             Paragraph('Every phrase here is a real Google autocomplete suggestion. Those are the endings Google offers while someone types, and Google builds them from what people actually search. '
                       'I started from %d buyer phrases across ten kinds of client, asked Google for its suggestions on each one, and collected %d different searches. '
                       'Then I removed searches from people who are not buyers (jobs, salaries, courses, tutorials, free templates), places outside your markets, and near copies, and kept the 1,000 that fit you best.' % (
                           sum(len(v) for v in __import__('keyword_research').SEEDS.values()), raw_count), P), Spacer(1, 6),
             Paragraph('Google Trends, past 12 months, worldwide (relative interest, highest = 100)', H2)]
    tr = [['Search', 'Average interest', 'Search', 'Average interest'],
          ['website design', 'about 45', 'ai agent', 'highest of its set'],
          ['ai automation', 'about 40', 'n8n', 'about half of ai agent'],
          ['app developer', 'about 16', 'game developer', 'low'],
          ['ai chatbot', 'about 16', 'booking system', 'very low'],
          ['web developer', 'about 7', 'ecommerce website', 'very low']]
    t = Table(tr, colWidths=[42 * mm, 36 * mm, 42 * mm, 44 * mm])
    t.setStyle(TableStyle([('FONT', (0, 0), (-1, 0), 'Helvetica-Bold', 9), ('FONT', (0, 1), (-1, -1), 'Helvetica', 9),
                           ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f3ece3')), ('GRID', (0, 0), (-1, -1), .4, colors.HexColor('#e2d9cd')),
                           ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'), ('TOPPADDING', (0, 0), (-1, -1), 5), ('BOTTOMPADDING', (0, 0), (-1, -1), 5)]))
    story += [t, Spacer(1, 6),
              Paragraph('Trends compares a few searches at a time and gives no exact volumes, so read these as a ranking: people search for website design and AI automation far more than for "web developer". '
                        'That is why the AI and website groups come first and are the largest. The two sets of five were measured separately, so the numbers are not comparable across sets.', S), Spacer(1, 8),
              Paragraph('What this list cannot tell you', H2),
              Paragraph('It has no monthly search counts. Those need a keyword tool such as Google Keyword Planner, which needs a Google Ads account. Google Analytics only shows people already on your site, so it cannot list searches you do not rank for yet. '
                        'Use this list to pick page titles, headings, blog posts and service pages, then watch which ones bring visits in Google Search Console.', P), Spacer(1, 8),
              Paragraph('The groups', H2)]
    counts = {}
    for g, k, s in rows:
        counts[g] = counts.get(g, 0) + 1
    gt = Table([['Group', 'Phrases']] + [[g, str(counts.get(g, 0))] for g, _ in ORDER] + [['Total', str(len(rows))]], colWidths=[100 * mm, 30 * mm])
    gt.setStyle(TableStyle([('FONT', (0, 0), (-1, -1), 'Helvetica', 9.5), ('FONT', (0, 0), (-1, 0), 'Helvetica-Bold', 9.5), ('FONT', (0, -1), (-1, -1), 'Helvetica-Bold', 9.5),
                            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f3ece3')), ('GRID', (0, 0), (-1, -1), .4, colors.HexColor('#e2d9cd')), ('ALIGN', (1, 0), (1, -1), 'RIGHT')]))
    story += [gt, PageBreak()]

    n = 0
    for g, _ in ORDER:
        items = [(k, s) for gg, k, s in rows if gg == g]
        if not items:
            continue
        story.append(Paragraph('%s <font size="10" color="#7b7269">(%d)</font>' % (g, len(items)), H2))
        data = [['#', 'Search phrase', 'Type', 'Found from']]
        for k, s in items:
            n += 1
            data.append([str(n), Paragraph(k, C), kind(k), Paragraph(s, S)])
        t = Table(data, colWidths=[12 * mm, 92 * mm, 18 * mm, 52 * mm], repeatRows=1)
        t.setStyle(TableStyle([('FONT', (0, 0), (-1, 0), 'Helvetica-Bold', 8.5), ('FONT', (0, 1), (-1, -1), 'Helvetica', 8.5),
                               ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1b1714')), ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                               ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#faf6f0')]),
                               ('LINEBELOW', (0, 0), (-1, -1), .25, colors.HexColor('#ece4d8')), ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                               ('TOPPADDING', (0, 0), (-1, -1), 3), ('BOTTOMPADDING', (0, 0), (-1, -1), 3), ('TEXTCOLOR', (0, 1), (0, -1), colors.HexColor('#7b7269'))]))
        story += [t, Spacer(1, 10)]
    doc = SimpleDocTemplate(PDF, pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm, topMargin=16 * mm, bottomMargin=16 * mm,
                            title='1,000 searches your clients type', author='Evans Ademilua')
    doc.build(story, onFirstPage=foot, onLaterPages=foot)


if __name__ == '__main__':
    import sys
    sys.path.insert(0, HERE)
    rows, avail, raw = pick()
    with open(CSV, 'w', encoding='utf-8', newline='') as f:
        w = csv.writer(f); w.writerow(['#', 'group', 'search phrase', 'type', 'found from'])
        for i, (g, k, s) in enumerate(rows, 1):
            w.writerow([i, g, k, kind(k), s])
    build(rows, avail, raw)
    print('kept', len(rows), 'of', raw, '| available after filtering:', avail)
