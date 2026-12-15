"""Poly Haven assets for the retail, residential, and park kit.
Coordinates are pixel offsets in the shared street texture, before gutters.
"""
facade='modular_urban_apartments_facade'
table='outdoor_table_chair_set_01'
picnic='wooden_picnic_table'
fixtures=[
    ('fire_hydrant',0,0,304,'fire_hydrant',256,0,128),
    ('fire_hydrant',1,0,96,'fire_hydrant',256,0,128),
    ('exterior_aircon_unit',0,0,276,'exterior_aircon_unit_01',384,0,128),
    ('planter_box_02',0,0,164,'planter_box_02',256,128,128),
    ('street_lamp_01',0,0,464,'street_lamp_01',384,128,128),
    ('utility_box_02',0,0,175,'utility_box_02',0,256,128),
    (table,0,0,292,table+'_chair',128,256,128),
    (table,1,0,200,table+'_table',256,256,128),
    (table,2,0,292,table+'_chair',128,256,128),
    (picnic,0,0,340,picnic+'_bottom',384,256,128),
    (picnic,0,1,180,picnic+'_top',0,384,128),
    (facade,2,0,523,facade+'_objects',0,0,256),
    (facade,128,0,267,facade+'_objects',0,0,256),
    (facade,35,0,120,facade+'_trim_02',128,384,128),
    ('lambis_shell',0,0,138,'lambis_shell',256,384,128),
]
