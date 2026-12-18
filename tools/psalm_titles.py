"""Split the title ("For the choirmaster. A Psalm of David.") off the front of Psalm verse 1.

The BSB prints the title as part of verse 1. Lamp shows it as a heading instead, so the
feed, read-aloud and memorize use just the verse.
"""
import re

TITLE_START = re.compile(
    r"^(For the choirmaster|Of David|Of Solomon|Of Asaph|Of the sons of Korah|Of Moses|Of Heman|Of Ethan|"
    r"A Psalm|A psalm|A Song|A song|A love song|A Maskil|A Miktam|A Shiggaion|A prayer|A Prayer|According to|"
    r"With stringed instruments|For the flutes|To the tune|For the dedication|For remembrance|To bring remembrance|"
    r"For the memorial|A petition|For the Sabbath|David's|Concerning|For instruction|To teach|Upon|For Jeduthun|"
    r"Of the choirmaster|A Psalm of praise|A song of ascents|A teaching|A praise|An instruction)\b"
)
# "When ..." is a title only when it tells the story behind the psalm (he/him/David...),
# not when it's the psalm itself ("When the LORD restored the captives of Zion...").
WHEN_STORY = re.compile(r"^(?:When|After)\b.*\b(he|him|his|David|Saul|Doeg|Ziphites|Philistines|Abimelech|Nathan|Absalom|Aram|Joab|Edom)\b")
SENTENCE = re.compile(r"^(.+?[.:?!][”’\"]?)\s+")


def split_title(v1: str):
    title, rest = [], v1
    while True:
        m = SENTENCE.match(rest)
        if not m:
            break
        s = m.group(1)
        if TITLE_START.match(s) or WHEN_STORY.match(s) or (title and s.endswith(":") and len(s) < 20):
            title.append(s)
            rest = rest[m.end():]
        else:
            break
    return " ".join(title), rest
