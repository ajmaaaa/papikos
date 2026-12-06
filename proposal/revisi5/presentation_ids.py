import re

def display_ids(value):
    value=re.sub(r'((?:Sequence|Activity) Diagram) UC-(\d{2})(?:-(\d{2}))?',
        lambda m:m[1]+' '+('SQ' if m[1].startswith('Sequence') else 'AD')+m[2]+(m[3] or ''),value)
    value=re.sub(r'\b(SD|AD|SK)-UC-(\d{2})(?:-(\d{2}))?',
        lambda m:('SQ' if m[1]=='SD' else m[1])+m[2]+(m[3] or ''),value)
    value=re.sub(r'\bUC-(\d{2})(?:-(\d{2}))?',lambda m:'UC'+m[1]+(m[2] or ''),value)
    value=re.sub(r'\b(FR|NFR|BR)-(\d{2})\b',r'\1\2',value)
    value=value.replace('UCD-PAPIKOS','UCDPAPIKOS').replace('RAT-PAPIKOS','RATPAPIKOS')
    value=re.sub(r'(?m)^(#{1,6}\s+\d+)\.\s+',r'\1 ',value)
    value=re.sub(r'\b((?:UC|SQ|AD|SK|FR|NFR|BR)\d+)[.:](?=\s)',r'\1',value)
    return value
