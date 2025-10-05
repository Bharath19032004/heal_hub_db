import h5py
import json
import keras
from keras import Sequential

def fix_and_convert(old_h5, new_h5):
    # --- Load old .h5 file ---
    with h5py.File(old_h5, "r") as f:
        config_str = f.attrs["model_config"]
        if isinstance(config_str, bytes):
            config_str = config_str.decode("utf-8")
        model_config = json.loads(config_str)

    # --- Map old layer names to new ones ---
    custom_objects = {
        "Sequential": Sequential,  # map Sequential
        "BatchNormalizationV1": keras.layers.BatchNormalization,  # map old BN -> new BN
    }

    # --- Recreate model from config ---
    model = keras.models.model_from_json(json.dumps(model_config), custom_objects=custom_objects)

    # --- Load weights manually ---
    with h5py.File(old_h5, "r") as f:
        model.load_weights(old_h5, by_name=True, skip_mismatch=False)

    # --- Save to new format ---
    model.save(new_h5)
    print(f"✅ Converted model saved to {new_h5}")

if __name__ == "__main__":
    old = "DNN_Nasality_model_combined_100.h5"
    new = "new_model_fixed.keras"  # use .keras format (recommended)
    fix_and_convert(old, new)
