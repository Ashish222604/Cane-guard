# Image credits

Frontend photography in `frontend/src/assets/stitch/` is illustrative marketing/reference
material. It is not used as model training data and does not represent live predictions.

| File | Source | License |
| --- | --- | --- |
| `leaf_rust.jpg` | [Sugarcane leaf rust](https://commons.wikimedia.org/wiki/File:Sugarcane_leaf_rust.jpg) by Zenyrgarden | CC BY-SA 4.0 |
| `leaf_mosaic.jpg` | [Sugarcane mosaic virus](https://commons.wikimedia.org/wiki/File:Sugarcane_mosaic_virus.jpg) by Jeffrey W. Lotz, FDACS / Bugwood.org | CC BY 3.0 US |
| `leaf_field.jpg` | [Flowering Sugarcane Field](https://www.flickr.com/photos/23512070@N08/4681648429) by carrotmadman6 | CC BY 2.0 |
| `leaf_red_rot.jpg` | [Fungal leaf spot and blight of sugarcane](https://www.flickr.com/photos/62295966@N07/14791708976) by Plant pests and diseases | CC0 1.0 |
| `leaf_ring_spot.jpg` | [Sugarcane leaf scald](https://www.flickr.com/photos/62295966@N07/12209805035) by Plant pests and diseases | CC0 1.0 |
| `leaf_yellow.jpg` | [Sugarcane yellow leaf syndrome virus](https://www.flickr.com/photos/62295966@N07/8260674805) by Plant pests and diseases | CC0 1.0 |
| `leaf_healthy.jpg` | [Raindrop on sugarcane leaf](https://pd.w.org/) via WordPress Photo Directory | CC0 1.0 |

CC0 files are credited for provenance even though attribution is not required. CC BY and
CC BY-SA files keep their original licenses; downstream reuse must preserve attribution and,
for CC BY-SA, share-alike terms.

## Training data

| Dataset | Source | License |
| --- | --- | --- |
| Sugarcane leaf dataset (Healthy, Mosaic, RedRot, Rust, Yellow) | [YaswanthReddy23/Sugarcane_leaf](https://huggingface.co/datasets/YaswanthReddy23/Sugarcane_leaf) | Not stated on the dataset card; used for local research/demo only |
| Reference dataset (11 classes) considered but not used | [Project-AgML/sugarcane_leaf_disease_classification](https://huggingface.co/datasets/Project-AgML/sugarcane_leaf_disease_classification) — Thite et al., *Data in Brief* 53 (2024) 110268 | CC BY 4.0 |

The training images live under `backend/data/raw/` and are git-ignored. They are not the same
as the illustrative marketing photography listed above.

