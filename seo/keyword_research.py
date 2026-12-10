"""Keyword research for people who need a developer: collects real search phrases from Google's autocomplete
(the suggestions Google shows while someone types, which come from what people actually search), for seed phrases
across every kind of client Evans serves, then keeps only phrases a buyer would type.
Writes seo/keywords_raw.json. Run: python seo/keyword_research.py"""
import json, os, re, time, urllib.parse, urllib.request

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'keywords_raw.json')

# group -> seed phrases (what a buyer starts typing)
SEEDS = {
    'Hire a developer': ['hire a developer', 'hire web developer', 'hire full stack developer', 'hire freelance developer', 'hire app developer', 'hire software developer', 'freelance web developer', 'full stack developer for hire', 'developer for hire', 'hire programmer', 'find a developer', 'need a developer', 'looking for a developer', 'web developer near me', 'app developer near me', 'software developer for startup', 'hire react developer', 'hire python developer', 'hire nextjs developer', 'hire bubble developer', 'outsource web development', 'remote developer for hire', 'contract developer', 'best freelance developer'],
    'Websites': ['website design for', 'website for small business', 'build a website for my business', 'website developer for', 'custom website', 'business website design', 'website redesign', 'landing page design', 'website for restaurant', 'website for salon', 'website for real estate', 'website for church', 'website for photographer', 'website for coach', 'website for law firm', 'website for dentist', 'website for contractor', 'website for gym', 'website for clinic', 'website for consultant', 'website for startup', 'fix my website', 'website maintenance', 'how much does a website cost', 'professional website', 'web design agency', 'web design company', 'website builder vs developer'],
    'Web apps and systems': ['build a web app', 'custom web application', 'web app development', 'saas development', 'build saas', 'mvp development', 'client portal', 'customer portal development', 'admin dashboard development', 'custom dashboard', 'business dashboard', 'crm development', 'custom crm', 'inventory management system', 'school management system', 'church management software', 'membership platform', 'booking system', 'appointment booking system', 'online booking for', 'scheduling system', 'payment system for', 'invoice system', 'internal tools', 'custom software for small business', 'erp for small business', 'property management software', 'hotel booking system', 'learning management system', 'marketplace development'],
    'AI and automation': ['ai developer', 'hire ai developer', 'build ai chatbot', 'ai chatbot for website', 'ai chatbot for business', 'custom gpt', 'ai agent development', 'build ai agent', 'ai automation agency', 'ai automation for small business', 'workflow automation', 'business process automation', 'n8n developer', 'n8n automation', 'zapier expert', 'make.com automation', 'automate my business', 'automate invoices', 'automate emails', 'whatsapp chatbot', 'whatsapp automation', 'ai customer service', 'ai voice agent', 'ai receptionist', 'rag chatbot', 'openai api developer', 'llm integration', 'ai engine for', 'ai tool for business', 'automate data entry', 'lead generation automation', 'crm automation'],
    'Mobile and desktop apps': ['mobile app development', 'build an app', 'app developer', 'ios app developer', 'android app developer', 'flutter developer', 'react native developer', 'app for my business', 'how much does an app cost', 'desktop app development', 'windows app developer', 'electron app developer', 'pwa development', 'app idea', 'turn my idea into an app', 'mvp app'],
    'Games': ['game developer for hire', 'hire game developer', 'browser game development', 'html5 game developer', 'web game development', 'quiz game for', 'multiplayer quiz app', 'trivia game app', 'custom game for', 'unity developer for hire', 'game for my brand', 'educational game development', 'gamification for'],
    'Online stores and payments': ['ecommerce website', 'ecommerce developer', 'online store for', 'shopify developer', 'woocommerce developer', 'sell online', 'payment integration', 'stripe integration', 'paystack integration', 'flutterwave integration', 'subscription website', 'checkout page'],
    'Tools and integrations': ['custom tool for', 'chrome extension developer', 'build chrome extension', 'api integration', 'api developer', 'google sheets automation', 'airtable developer', 'bubble.io developer', 'webflow developer', 'wordpress developer', 'fix bug in', 'website speed optimization', 'seo for website', 'migrate website', 'web scraping', 'data dashboard', 'presentation software for church', 'church projection software', 'qr code for business'],
    'By location': ['web developer lagos', 'web developer nigeria', 'website design lagos', 'app developer nigeria', 'web developer dubai', 'website design dubai', 'web developer kuwait', 'website design kuwait', 'web developer uae', 'web developer usa', 'web developer uk', 'freelance developer africa', 'web developer kenya', 'web developer ghana', 'web developer abuja', 'web developer saudi arabia'],
    'Questions people ask': ['how to find a developer', 'how to hire a developer', 'where to find developers', 'who can build', 'can someone build', 'how to build a website for my business', 'how to build an app without coding', 'how to automate', 'how to get more customers', 'how to take bookings online', 'how to make a chatbot', 'what does a full stack developer do', 'is it worth hiring a developer', 'freelancer or agency', 'cost to build'],
}
BAD = re.compile(r'\b(salary|salaries|jobs?|vacanc|intern|course|courses|tutorial|learn|learning to|bootcamp|resume|cv\b|interview|certification|degree|roadmap|udemy|coursera|reddit|youtube|meaning|definition|quiz answers|pdf|free download|crack|apk|hiring now|remote jobs|work from home|for students|for beginners|w3schools|github|stack overflow|vs code|chatgpt login|login)\b', re.I)
TAILS = ['', ' for', ' for small business', ' near me', ' cost']


def suggest(q):
    url = 'https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&q=' + urllib.parse.quote(q)
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=15) as r:
        data = json.loads(r.read().decode('utf-8', 'replace'))
    return data[1] if len(data) > 1 else []


if __name__ == '__main__':
    found = {}
    if os.path.exists(OUT):
        found = json.load(open(OUT, encoding='utf-8'))
    done = set(found.get('_queried', []))
    rows = found.get('rows', {})
    for group, seeds in SEEDS.items():
        for seed in seeds:
            for tail in TAILS:
                q = seed + tail
                if q in done:
                    continue
                try:
                    for s in suggest(q):
                        s = s.strip().lower()
                        if s and not BAD.search(s) and s not in rows:
                            rows[s] = {'group': group, 'seed': seed}
                except Exception as ex:
                    print('skip', q, ex)
                done.add(q)
                time.sleep(0.25)
        print(group, 'total so far', len(rows), flush=True)
        json.dump({'_queried': sorted(done), 'rows': rows}, open(OUT, 'w', encoding='utf-8'), indent=1)
    print('done', len(rows))
