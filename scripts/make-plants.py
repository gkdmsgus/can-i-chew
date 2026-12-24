# 식물 표를 만든다. 이름이 아니라 학명으로 ASPCA 목록과 맞춘다. (aspca.json은 목록 두 쪽을 읽어 만든 중간 파일)
# 판정은 동물마다 따로 적는다: cat은 고양이 목록, dog는 개 목록의 것이다. verdict는 둘을 함께 키울 때의 판정으로, 한쪽이라도 해로우면 해로움이다.
import json, sys
A = json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'data/aspca.json', encoding='utf-8'))
OX = "입안이 따갑고 부음, 침 흘림, 토함"
SAP = "토함, 침 흘림, 기운 없음"
FIC = "배탈, 피부 자극"
S, G, N = "species", "genus", "article"  # N: 목록이 아니라 ASPCA 글에서 확인한 것
# id, 이름, 학명, ASPCA 쪽, 맞춘 수준, 증상, 그림, 다른 이름
P = [
 ("snake-plant","산세베리아","Sansevieria trifasciata","snake-plant",S,"메스꺼움, 토함, 설사","sword",["산세비에리아","산세비에리","스네이크 플랜트","시어머니 혀"]),
 ("stuckyi","스투키","Sansevieria stuckyi","snake-plant",G,"메스꺼움, 토함, 설사","rod",["스투기"]),
 ("pothos","스킨답서스","Epipremnum aureum","golden-pothos",S,OX,"vine",["포토스","페토스","골든포토스"]),
 ("zz","금전수","Zamioculcas zamiifolia","NEWS",N,OX,"zz",["돈나무 (금전수)","ZZ플랜트","자미오쿨카"]),
 ("rubber","인도고무나무","Ficus elastica","weeping-fig",G,FIC,"tree",["멜라니 (고무나무)","멜라니고무나무","멜라닌 고무나무","수채화고무나무"]),
 ("bengal","뱅갈고무나무","Ficus benghalensis","weeping-fig",G,FIC,"tree",["뱅골고무나무","벵갈고무나무"]),
 ("benjamin","벤자민고무나무","Ficus benjamina","fig",S,FIC,"tree",["벤자민"]),
 ("fiddle","떡갈고무나무","Ficus lyrata","weeping-fig",G,FIC,"tree",["떡갈나무","떡갈잎고무나무"]),
 ("ficus","고무나무","Ficus","weeping-fig",G,FIC,"tree",["고무나무류"]),
 ("monstera","몬스테라","Monstera deliciosa","swiss-cheese-plant",S,OX,"split",["몬스테라 델리시오사"]),
 ("peace-lily","스파티필름","Spathiphyllum","peace-lily",G,OX,"spathe",["스파티필룸","스파티필럼","스파트필름","평화의 백합","평화백합"]),
 ("anthurium","안시리움","Anthurium","flamingo-flower",G,OX,"spathe",["안스리움","안수리움"]),
 ("alocasia","알로카시아","Alocasia","alocasia",G,OX,"split",[]),
 ("aglaonema","아글라오네마","Aglaonema","chinese-evergreen",G,OX,"tree",["스노우 사파이어 (아글라오네마 품종)"]),
 ("dracaena","드라세나","Dracaena","dracaena",G,SAP,"spiky",["드라세나 드라코"]),
 ("marginata","마지나타","Dracaena marginata","madagascar-dragon-tree",S,SAP,"spiky",["Dracaena marginata","드라세나 마지나타","드라세나 마지나타 레인보우","붉은가장자리드라세나"]),
 ("corn-plant","행운목","Dracaena fragrans","corn-plant",S,SAP,"spiky",["드라세나 맛상게아나"]),
 ("strelitzia","극락조화","Strelitzia reginae","bird-paradise-flower",S,"가벼운 메스꺼움, 토함, 졸림. 열매와 씨가 주된 원인","banana",["극락조","스트렐리치아","극락조 (Strelitzia)"]),
 ("ivy","아이비","Hedera helix","english-ivy",S,"토함, 배 아픔, 침 흘림, 설사","vine",["잉글리시 아이비"]),
 ("clivia","군자란","Clivia","clivia-lily",G,"토함, 침 흘림, 설사. 많이 먹으면 경련. 뿌리 쪽이 가장 독함","sword",[]),
 ("schefflera","셰플레라","Schefflera","schefflera",G,OX,"tree",["홍콩야자","쉐플레라","쉐플렐라"]),
 ("zamia","멕시코소철","Zamia furfuracea","cardboard-cycad",S,"토함, 간 손상. 목숨이 위험할 수 있음","palm",[]),
 ("sago","소철","Cycas revoluta","sago-palm",S,"토함, 검은 변, 황달, 간 손상. 목숨이 위험할 수 있음","palm",["소철나무","사고야자"]),
 ("holly","호랑가시나무","Ilex cornuta","holly",G,"토함, 설사, 기운 없음","tree",[]),
 ("aloe","알로에","Aloe vera","aloe",S,"토함, 설사, 기운 없음","sword",["알로에 베라","알로에 베라 식물"]),
 ("lucky-bamboo","개운죽","Dracaena sanderiana","dracaena",G,SAP,"rod",[]),
 ("syngonium","싱고늄","Syngonium podophyllum","arrow-head-vine",S,OX,"split",["싱고니움"]),
 ("philodendron","필로덴드론","Philodendron","philodendron-pertusum",G,OX,"split",["필로덴드론 브라질","필로덴드론 셀로움","셀렘"]),
 ("dieffenbachia","디펜바키아","Dieffenbachia","dieffenbachia",G,OX,"tree",[]),
 ("jade","염좌","Crassula","jade-plant",G,"토함, 기운 없음","tree",["제이드 플랜트","옥식물"]),
 ("areca","아레카야자","Dypsis lutescens","areca-palm",S,"","palm",[]),
 ("pachira","파키라","Pachira aquatica","money-tree",S,"","braid",["돈나무 (파키라)","행복나무 (파키라)","파키라 외목대"]),
 ("parlor","테이블야자","Chamaedorea elegans","good-luck-palm",S,"","tall",[]),
 ("phalaenopsis","호접란","Phalaenopsis","phalaenopsis-orchid",G,"","orchid",[]),
 ("rhapis","관음죽","Rhapis excelsa","lady-palm",G,"","fan",[]),
 ("hoya","호야","Hoya carnosa","honey-plant",S,"","vine",[]),
 ("kentia","켄차야자","Howea forsteriana","kentia-palm",S,"","tall",["켄챠야자","켄티아야자","겐차야자"]),
 ("staghorn","박쥐란","Platycerium bifurcatum","common-staghorn-fern",S,"","fern",[]),
 ("spider","접란","Chlorophytum comosum","spider-plant",S,"","fern",["스파이더 플랜트","클로로피텀","나비란"]),
 ("boston","보스턴고사리","Nephrolepis","boston-fern",G,"","fern",["보스턴 고사리","보스톤 고사리"]),
 ("bamboo-palm","대나무야자","Chamaedorea","bamboo-palm",G,"","palm",[]),
 ("peperomia","페페로미아","Peperomia","ivy-peperomia",G,"","tree",[]),
 ("calathea","칼라데아","Calathea","calathea",G,"","tree",["칼라데아 오르비폴리아"]),
 # 꽃집에서 흔한 꽃. 증상은 ASPCA 식물 쪽의 Clinical Signs를 옮겼다 (2026-12-24 확인)
 ("lily","백합","Lilium","lily",G,"신부전(콩팥이 일을 못 함)","bloom",[]),  # 고양이 목록에만 해로움, 개 목록에는 독성 없음
 ("daylily","원추리","Hemerocallis","day-lilies-many-varieties",G,"토함, 입맛 없음, 기운 없음, 신부전. 목숨이 위험할 수 있음","bloom",[]),  # 고양이 목록에만 해로움
 ("tulip","튤립","Tulipa","tulip",G,"토함, 기운 없음, 설사, 침 흘림. 알뿌리에 독이 가장 많음","bloom",["튜립"]),
 ("mum","국화","Chrysanthemum","chrysanthemum",G,"토함, 설사, 침 흘림, 비틀거림, 피부염","bloom",[]),
 ("hydrangea","수국","Hydrangea","hydrangea",G,"토함, 기운 없음, 설사","bloom",[]),
 ("kalanchoe","칼랑코에","Kalanchoe","kalanchoe",G,"토함, 설사. 드물게 심장 박동 이상","bloom",["칼란코에","카랑코에"]),
 ("lavender","라벤더","Lavandula","lavender",G,"메스꺼움, 토함, 입맛 없음","bloom",["라벤다"]),
 ("eucalyptus","유칼립투스","Eucalyptus","eucalyptus",G,"침 흘림, 토함, 설사, 기운 없음, 힘 빠짐","tree",[]),
 ("yucca","유카","Yucca","yucca",G,"토함","spiky",["유카 (식물)"]),
 ("rose","장미","Rosa","rose",G,"","bloom",[]),
]
# ASPCA가 학명을 다르게 적은 것. 라벤더(Lavandula)는 원문에 Lavendula angustifolia로 올라 있어 그 표기로 맞춘다.
SPELL={"lavender":"Lavendula"}
U = [("cactus","선인장","Cactaceae","rod",[],"종류가 많아 이름만으로는 알 수 없습니다. 독이 없어도 가시에 다칠 수 있습니다."),("orchid","서양란","Orchidaceae","orchid",["하얀 서양란"],"호접란은 독성 없음으로 올라 있지만 다른 난은 종류를 알아야 합니다."),
 ("pilea","필레아페페","Pilea peperomioides","tree",["필레아 페페로미오이데스","필레아 페페로미아"],""),("manryang","만냥금","Ardisia","tree",[],""),("ravenala","여인초","Ravenala madagascariensis","banana",["여인초 (혹은 자이언트 극락조)","극락조화(여인초)"],"꽃집에서 극락조화와 이름이 섞여 쓰입니다. 극락조화는 해롭다고 나옵니다."),
 ("olive","올리브 나무","Olea europaea","tree",["올리브나무","올리브"],""),("ardisia","산호수","Ardisia pusilla","tree",[],""),("crenata","백량금","Ardisia crenata","tree",[],""),
 ("nokbosu","녹보수","Radermachera sinica","tree",[],""),("happy","해피트리","Heteropanax fragrans","tree",[],""),("yuju","유주나무","Citrus","tree",[],"귤 종류입니다. ASPCA는 귤 종류 여럿을 해롭다고 적습니다."),
 ("goldcrest","율마","Cupressus macrocarpa","fern",[],""),("osmunda","고비","Osmunda japonica","fern",[],""),("selaginella","부처손","Selaginella tamariscina","fern",[],"")]
NOTE={"zz":"꽃집에서 돈나무라고도 부릅니다. 파키라도 돈나무라고 불리는데, 파키라는 독성 없음으로 올라 있습니다.","pachira":"꽃집에서 돈나무라고도 부릅니다. 금전수도 돈나무라고 불리는데, 금전수는 해롭습니다. 살 때 잎 모양을 확인하세요."}
out=[]; bad=0
for i,ko,sci,slug,lv,sign,shape,alt in P:
    if slug!="NEWS":
        c,d=A['cats'].get(slug),A['dogs'].get(slug)
        if not c or not d or c[1]!=d[1]: print("목록에 없거나 두 목록의 학명이 다름",i,slug,c,d); bad+=1; continue
        asci,ref=c[1],"https://www.aspca.org/pet-care/aspca-poison-control/toxic-and-non-toxic-plants/"+slug
        if lv not in (S,G): print("맞춘 수준 이상",i,lv); bad+=1
        want=SPELL.get(i) or (sci.split()[0] if lv==G else sci)
        if want.lower() not in asci.lower(): print("학명 다름",i,sci,"|",asci); bad+=1
        cat,dog=("toxic" if x[2]=="T" else "safe" for x in (c,d))
    if slug=="NEWS": cat=dog="toxic"; ref,asci="https://www.aspca.org/news/these-houseplants-can-cause-trouble-your-pets","Zamioculcas spp."
    both="toxic" if "toxic" in (cat,dog) else "safe"
    if (both=="toxic")!=bool(sign): print("증상 칸 이상",i); bad+=1
    out.append(dict(id=i,name=ko,sci=sci,verdict=both,cat=cat,dog=dog,match=lv,refSci=asci,ref=ref,sign=sign,shape=shape,alt=alt,note=NOTE.get(i,"")))
for i,ko,sci,shape,alt,note in U: out.append(dict(id=i,name=ko,sci=sci,verdict="unknown",cat="unknown",dog="unknown",match="",refSci="",ref="",sign="",shape=shape,alt=alt,note=note))
if bad: raise SystemExit(f"목록과 맞지 않는 줄이 {bad}개라 저장하지 않았습니다")
json.dump(out,open('src/data/plants.json','w',encoding='utf-8',newline='\n'),ensure_ascii=False,indent=1)
print(len(out),"종, 이상",bad, {a:{k:sum(p[a]==k for p in out) for k in("toxic","safe","unknown")} for a in("cat","dog")}, "동물마다 다른 것:",[p['name'] for p in out if p['cat']!=p['dog']])
