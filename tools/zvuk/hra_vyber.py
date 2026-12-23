# Ruční výběr zvuků hry. Varianty odděluje |, vrstvy +. Vrstva: kód[*rychlost][@dB][<začátek s][>zpoždění s]; ~ hledá podle původního názvu.
H="""
nyt .42 -3 | vystrel_puska_07+delo_10*1.5@-8 | vystrel_puska_06+delo_24*1.4@-9 | vystrel_puska_14+delo_03*1.4@-9 | vystrel_puska_05 | vystrel_puska_16 | vystrel_puska_08*.9+delo_10*1.6@-9
nyt2 .8 -1 | delo_08 | delo_24 | delo_10*1.1 | delo_03*1.1
plamen .75 -4 | plamenomet_02 | plamenomet_06*.8 | plamenomet_01*.85 | plamenomet_08<1 | plamenomet_05*.8
pist .55 -5 | hydraulika_14+para_16@-4 | para_02 | para_03 | hydraulika_17
rozbeh 1.3 -4 | hydraulika_13*.9 | hydraulika_22<1.2*.8
uder .7 -1 | kov_tezky_18+kov_tezky_05@-6 | kov_tezky_13 | kov_tezky_02 | kov_tezky_15*.85 | kov_tezky_03*.8 | kov_tezky_06*.8
houfnice 2.4 1 | delo_05+kov_tezky_13@-12 | delo_15 | delo_04+vzdaleny_04@-6 | delo_02 | delo_07
vybuch 1.9 0 | maly_09 | maly_02 | maly_12 | maly_08 | maly_15 | maly_06
vybuch1 1.8 0 | maly_16+maly_10@-3 | velky_04 | maly_01+zriceni_17@-8 | maly_10*.9
vybuch2 3 2 | velky_05 | velky_08 | velky_20+velky_10@-4 | velky_09
vybuch_velky 3.4 3 | velky_02*.85 | velky_13*.9 | velky_06*.9
svist 1.1 -6 | prulet_11 | svist_04 | prulet_08
lava 1.2 0 | plazma_02+plamenomet_02@-4 | plamenomet_02*.8+plazma_06@-5 | plazma_14*.8
lavadopad 1.6 -1 | plamenomet_04*.8+maly_15@-8 | plamenomet_09*.8 | plamenomet_08<2*.85
odpich 3 2 | velky_12+plamenomet_08<1@-4 | velky_10*.8+plamenomet_09*.7@-3
magnet 1.4 -1 | vyboj_14*.9 | vyboj_05<.5*.8
oblouk .65 -2 | vyboj_13 | vyboj_06 | vyboj_09 | vyboj_02 | vyboj_11
srot .7 -9 | kov_lehky_09 | kov_lehky_08 | dilna_01 | kov_lehky_05
krumpac .4 -9 | kamen_02 | kamen_09 | kamen_04 | kamen_03 | kamen_08
kladivo .5 -7 | dilna_04 | dilna_07 | dilna_06 | dilna_18 | kov_lehky_13
osten .32 -4 | maso_09 | sliz_14*1.15 | maso_08*1.2 | sliz_11*1.2 | sliz_09*1.2
kous .26 -5 | maso_09*1.1 | maso_12*1.3 | maso_21 | maso_18*1.3 | sliz_19*1.2
chnap .5 0 | maso_16*.9 | maso_12*.8+maso_07@-3 | maso_07*.8 | maso_20*.7
natah .5 -7 | sliz_03 | sliz_06 | sliz_10
bublina .7 -3 | zvoda_12*.8 | zvoda_06*.8 | zvoda_03 | zvoda_11*.9 | zvoda_09*.8
kapka .35 -5 | sliz_01 | sliz_09 | zvoda_09 | sliz_11 | zvoda_06
chapadlo .45 -5 | svist_03 | svist_12*.85 | cepel_04 | svist_07
velryba 2.4 0 | hlubina_04*.7 | hlubina_05*.55 | hlubina_02<2*.7 | hlubina_12<.5*.6
zpevhlubin 4.4 3 | hlubina_03*.55+hloubka_02@-6 | hlubina_02<6*.5+hloubka_07@-6
zpevdopad 1.4 0 | energie_06*.8 | uder_02*.8 | uder_09*.6
vabeni 3.4 0 | hlubina_02<10*.9 | anomalie_04<3*.9
mlha 2.6 -6 | para_01*.8 | para_13*.7
smrt_tvor 1 -3 | skrek_04 | skrek_07*.7 | smrt_04 | smrt_10*1.15 | skrek_06 | skrek_17
smrt_tvor2 2.6 1 | rev_13*.8 | rev_10*.75 | rev_06*.7 | smrt_11*.7
cepel .45 -5 | cepel_02 | cepel_03 | cepel_07 | cepel_15 | cepel_04 | cepel_14
sklo .6 -7 | sklo_11 | sklo_21 | sklo_10 | sklo_14 | sklo_02
sopran .65 -4 | laser_05 | laser_22 | laser_13 | laser_04 | laser_14
flazolet .5 -5 | laser_09*1.1 | laser_02*1.15 | laser_15*1.2 | laser_20
fuga .55 -4 | plazma_10+cepel_02@-4 | laser_05*1.2+cepel_07@-4 | laser_12*1.1
kanonnab .8 -7 | plazma_07 | ~Charge Up*1.2
kanon 1.5 0 | energie_06+plazma_06@-3 | energie_11*1.1 | plazma_14 | plazma_12
requiem 1.1 -2 | plazma_08*.85 | laser_17*.8 | laser_03*.85 | laser_10*.8
finale 5 2 | plazma_02*.6+stoupani_05<4@-5
cocka .6 -6 | laser_17*1.2 | laser_20*.9 | laser_06*.8
souzvuk 3.2 0 | krystal_15 | krystal_08
ticho 2.2 0 | hloubka_03 | hloubka_04*.9
imploze 1.5 1 | energie_02+energie_06>.35@-2 | energie_11 | energie_05+hloubka_09@-2
cink .7 -8 | krystal_14 | krystal_06 | krystal_11 | krystal_04 | krystal_05
smrt_sklo 1.1 -3 | sklo_09 | sklo_05 | sklo_12 | sklo_17 | sklo_04
smrt_sklo2 2.4 1 | sklo_01+energie_06@-3 | sklo_08*.85 | sklo_15*.8+energie_05@-4 | sklo_06*.85
zasah_stit .5 -8 | ~Energy impact 2 | ~Energy impact 4 | ~magicShield block | ~^sfx.?04a
polozit 1 -2 | kov_tezky_14 | kov_tezky_13 | mechanismus_01*1.2
zasad 1 -2 | maso_17 | sliz_06 | sliz_04
zaloz 1.5 -3 | teleport_13 | teleport_12 | teleport_04
hotovo_hut 1.9 0 | para_09 | para_15<.5
hotovo_priliv 2.4 0 | vrceni_04*.7 | vrceni_03*.6
hotovo_chor 2.4 0 | krystal_08+teleport_13@-4 | krystal_15+teleport_11@-4
zrusit .9 -5 | mechanismus_11 | mechanismus_04
zboreni_hut 3.4 3 | zriceni_16+velky_20@-4 | zriceni_11+velky_10@-4 | zriceni_07+maly_09@-3
zboreni_priliv 3 2 | rev_01*.6+sliz_16@-4 | rev_22*.6+sliz_13@-4
zboreni_chor 3.2 2 | sklo_19*.85+energie_06@-3 | sklo_06*.8+zriceni_13@-4 | sklo_08*.75+energie_11@-5
naraz 1.6 -1 | zriceni_13 | zriceni_03 | zriceni_17 | zriceni_15*.8
cvak .8 -7 | mechanika_11 | mechanika_02 | mechanika_05 | mechanika_19 | mechanika_15
kroky .5 -10 | stroj_07 | stroj_05 | stroj_06 | kroky_01*.7
rampa 1.6 -4 | hydraulika_13+kov_tezky_14>.75@-6 | hydraulika_11+kov_tezky_13>.65@-7
usti 1.5 -4 | zvoda_12*.55+vrceni_04*1.1@-9 | zvoda_06*.55+vrceni_03@-9
pole_zap .8 -7 | teleport_13*1.15 | teleport_12*1.1
pole_vyp .9 -6 | teleport_11 | teleport_09*.85
servo .7 -9 | hydraulika_01 | hydraulika_15 | hydraulika_20 | hydraulika_10*1.2
rev_male .9 -6 | vrceni_08*1.3 | vrceni_12 | hmyz_02 | vrceni_17*1.3 | hmyz_05
misto 3 1 | anomalie_07+svist_08@-5 | anomalie_12*.6+anomalie_04<4@-6 | anomalie_06*.8
nalez 1.6 -2 | odmena_04 | odmena_01
strazce 3.4 4 | rev_08*.75 | rev_13*.65 | rev_02*.7
strazce_utok 1.2 0 | vrceni_08*.7 | rev_06*.8 | rev_16*.9
meteor 2.4 3 | prulet_11*.7+svist_02*.5@-4 | prulet_08*.6+velky_01@-9
dopad 5 5 | velky_02*.7+velky_05@-4 | velky_13*.7+zriceni_09@-7
anaer .8 -3 | skrek_01 | vrceni_12 | skrek_17 | skrek_09*.8
enzym .7 -8 | sliz_05 | sliz_04 | sliz_08 | sliz_15
houf 1.3 -6 | pohyb_08*1.5+hmyz_05@-9 | pohyb_12*1.6+skrek_06*1.2@-13 | pohyb_08<2*1.4+hmyz_02@-10
krotke .9 -9 | vrceni_13*.8 | vrceni_14*1.3 | vrceni_02*1.2 | skrek_20*.8
dar .8 -7 | sliz_06+krystal_04@-9 | sliz_10+krystal_05@-9 | sliz_04+krystal_06@-9
dravec 1.3 -1 | vrceni_18*.8+skrek_16*.7@-6 | vrceni_12*.7 | skrek_17*.65 | vrceni_01*.6
dravec_utok .6 -3 | maso_16+vrceni_18*1.1@-8 | maso_12*.85+skrek_12@-9 | maso_07*.85+vrceni_01@-9
nora 1 0 | hlina_03+sliz_16*.8@-3 | hlina_05+sliz_13*.8@-3 | hlina_08*.9+maso_20*.8@-3
dal_tvor 3.4 -6 | hlubina_05*.6 | skrek_14*.7 | skrek_19*.7 | hlubina_12*.8
dal_kov 3.4 -8 | kov_tezky_11 | mechanismus_13*.6 | mechanismus_14*.7 | mechanismus_04*.6
dal_dunit 5 -6 | vzdaleny_02 | vzdaleny_06 | vzdaleny_07
houfnice_dal 2.6 -3 | delo_21 | delo_13 | delo_20
vybuch_dal 2.4 -3 | vzdaleny_04 | vzdaleny_02<1 | vzdaleny_05 | hloubka_06
ui_klik .12 -10 | klik_16 | klik_06
ui_najeti .06 -20 | klik_12
ui_ne .35 -7 | chyba_07 | chyba_06
ui_polozit .4 -7 | kov_tezky_03*1.1
ui_poplach 1.1 -3 | poplach_02 | poplach_07
ui_radar 2.4 -6 | hlubina_13
ui_rozkaz .12 -12 | klik_12*.8 | klik_09 | klik_20*.8
ui_sken .6 -12 | svist_12*.8+potvrzeni_13*.75>.06@-6
ui_vyber .9 -7 | potvrzeni_04 | potvrzeni_07
ui_zpet .3 -10 | klik_10*.8
ui_zahada 3.4 0 | stoupani_06<3 | hloubka_02 | stoupani_07<4
ui_vypadek 3.4 1 | hloubka_05 | hloubka_08
"""
L="""
amb_vitr 12 | vitr_04
amb_noc 12 | podzemi_04
amb_noc2 12 | podzemi_06
amb_sul 12 | vitr_13*1.1
amb_sopka 12 | sopka_09*.6
amb_sopka2 12 | dron_04*.85
amb_boure 12 | vitr_09
amb_mlha 11 | dron_09
smyc_stroje 9 | motor_13*.85
smyc_tvorove 9 | noc_03*.55
smyc_pole 9 | pole_12
"""
