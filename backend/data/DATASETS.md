# Datasets
| Source | Name / URL | License | Used for |
|---|---|---|---|
| Hugging Face | NetConfEval/NetConfEval | MIT | generator tests, config samples |
| Hugging Face | Smarneh/NIT | check dataset card | intent classifier + generator examples |
| Hugging Face | hbnunlp/NetConfigQA2.1 | CC-BY-4.0 | classifier + evaluation |
| Hugging Face | darkknight25/Networking_Commands_Dataset | check dataset card | RAG knowledge base |
| Hugging Face | hanungaddi/router-configuration | check dataset card | sample router configs |
| GitHub | batfish/pybatfish (networks/example, example-filters) | Apache-2.0 | topology snapshot (already in snapshot_v1) |

No labelled safe/unsafe config dataset exists. The risk dataset will use real configs as "safe" and
fault-injected copies as "unsafe" (GroupKFold by source config id). Say this in the README.
