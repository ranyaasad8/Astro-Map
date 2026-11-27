
import pandas as pd
import json

from pathlib import Path
from astropy import units as u
from astropy.coordinates import SkyCoord

# --------------------------------
# 1. Define file locations
# --------------------------------

input_file = Path(
    "astronomy-data/raw/hyg_v44.csv"
)

output_file = Path(
    "src/data/stars.json"
)

# --------------------------------
# 2. Read the HYG database
# --------------------------------

print("Loading HYG database...")

df = pd.read_csv(input_file)

print("Original stars:", len(df))

# --------------------------------
# 3. Filter the data
# --------------------------------

# Keep stars with magnitude <= 6
df = df[df["mag"] <= 6.0].copy()

# Remove stars without coordinates
df = df.dropna(
    subset=["ra", "dec"]
)

# Reset the index after filtering
df = df.reset_index(drop=True)

print("Stars after filtering:", len(df))

# --------------------------------
# 4. Convert coordinates
# --------------------------------

print("Processing coordinates...")

coordinates = SkyCoord(
    ra=df["ra"].to_numpy() * u.hourangle,
    dec=df["dec"].to_numpy() * u.deg,
    frame="icrs"
)

# --------------------------------
# 5. Create our star dataset
# --------------------------------

stars = []

for i, row in df.iterrows():

    star = {

        "id": f"hyg_{int(row['id'])}",

        "name": (
            str(row["proper"])
            if pd.notna(row["proper"])
            else None
        ),

        "ra": float(
            coordinates.ra.degree[i]
        ),

        "dec": float(
            coordinates.dec.degree[i]
        ),

        "magnitude": float(row["mag"]),

        "absoluteMagnitude": (
            float(row["absmag"])
            if pd.notna(row["absmag"])
            else None
        ),

        "hip": (
            int(row["hip"])
            if pd.notna(row["hip"])
            else None
        ),

        "hr": (
            int(row["hr"])
            if pd.notna(row["hr"])
            else None
        ),

        "designation": (
            str(row["bf"])
            if pd.notna(row["bf"])
            else None
        ),

        "constellation": (
            str(row["con"])
            if pd.notna(row["con"])
            else None
        )

    }

    stars.append(star)

# --------------------------------
# 6. Export to JSON
# --------------------------------

output_file.parent.mkdir(
    parents=True,
    exist_ok=True
)

with open(
    output_file,
    "w",
    encoding="utf-8"
) as file:

    json.dump(
        stars,
        file,
        indent=2
    )

print("Processing complete!")

print("Total processed stars:", len(stars))

print("Saved to:", output_file)
