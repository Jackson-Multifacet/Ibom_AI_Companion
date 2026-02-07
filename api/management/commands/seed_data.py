
from django.core.management.base import BaseCommand
from api.models import CulturalAsset, Tribe

class Command(BaseCommand):
    help = 'Seeds the database with initial cultural data and tribes'

    def handle(self, *args, **kwargs):
        self.stdout.write('Seeding Cultural Assets...')
        
        # Indigenous Knowledge Base
        assets = [
            {
                "title": "Afang Soup",
                "category": "food",
                "content": "Afang soup is the most iconic dish of Akwa Ibom. It is made from Afang leaves (Gnetum africanum) and Water leaves. It is rich, leafy, and usually prepared with periwinkles, dry fish, and meat. It serves as a major ceremonial dish.",
                "keywords": "afang, soup, food, delicacy, eat, hungry"
            },
            {
                "title": "Ekpang Nkukwo",
                "category": "food",
                "content": "Ekpang Nkukwo is a special cocoyam porridge wrapped in cocoyam leaves. It is a labor-intensive meal often referred to as the 'Meal of Love' due to the effort required to wrap each piece. It represents patience and care.",
                "keywords": "ekpang, nkukwo, food, cocoyam, porridge"
            },
            {
                "title": "Ibom Connection / Plaza",
                "category": "location",
                "content": "The Ibom Plaza in Uyo is a historic city center. It was built around a large open theater and features a beautiful landscaping. It was traditionally the center of social life in Uyo.",
                "keywords": "plaza, uyo, location, center, hang out"
            },
            {
                "title": "Creation of the State",
                "category": "history",
                "content": "Akwa Ibom State was created on September 23, 1987, by General Ibrahim Babangida. It was carved out of the former Cross River State. The capital is Uyo.",
                "keywords": "creation, history, 1987, babangida, state"
            },
            {
                "title": "Common Greetings",
                "category": "language",
                "content": "Common Ibibio greetings: 'Abadie' (How are you?), 'Soso' (Welcome/Well done), 'Idara' (Joy/Welcome). To respond to Abadie, you say 'Idem fo' (I am fine).",
                "keywords": "greeting, hello, hi, abadie, soso, language, speak"
            },
            {
                "title": "The Ibibio People",
                "category": "history",
                "content": "The Ibibio are the largest ethnic group in Akwa Ibom. They are an ancient coastal people known for their art, masquerades (Ekpo), and republican social structure.",
                "keywords": "ibibio, people, tribe, ethnic, group"
            },
             {
                "title": "Mary Slessor",
                "category": "history",
                "content": "Mary Slessor was a Scottish missionary who lived among the Efik/Ibibio people. She is celebrated for stopping the killing of twins in the region.",
                "keywords": "mary slessor, history, twins, missionary"
            }
        ]

        for item in assets:
            CulturalAsset.objects.get_or_create(
                title=item['title'],
                defaults={
                    'category': item['category'],
                    'content': item['content'],
                    'keywords': item['keywords']
                }
            )
            
        self.stdout.write(self.style.SUCCESS(f'Successfully seeded {len(assets)} cultural assets.'))

        # Community Tribes
        self.stdout.write('Seeding Tribes...')
        tribes = [
            {'name': 'Uyo Tech Connect', 'desc': 'Hub for developers, designers, and founders in Uyo.', 'bg': 'bg-blue-600'},
            {'name': 'Afang Lovers Assoc.', 'desc': 'Dedicated to the appreciation of the state dish.', 'bg': 'bg-green-600'},
            {'name': 'Ibom Business Network', 'desc': 'Connecting entrepreneurs and investors.', 'bg': 'bg-purple-600'},
            {'name': 'Annang Heritage', 'desc': 'Celebrating the history and art of Annang land.', 'bg': 'bg-red-600'},
            {'name': 'Eket Coastal Club', 'desc': 'For those who love the ocean and oil city vibes.', 'bg': 'bg-cyan-600'},
        ]

        for t in tribes:
            Tribe.objects.get_or_create(
                name=t['name'],
                defaults={
                    'description': t['desc'],
                    'avatar_bg': t['bg']
                }
            )
        self.stdout.write(self.style.SUCCESS('Tribes seeded.'))
