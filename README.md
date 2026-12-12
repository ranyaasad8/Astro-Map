# Astro-Map
This is an interactive Duolingo-Style learning platform, but for astronomy. 
# The Problem
For beginner astronomers who want to memorise constellations and stars in the night sky, the options are severely limited. Normal flashcard apps don't really work, as memorising constellations is more than just knowing about a tiny patch of the sky. Locating them means people should understand where constellations and stars are relative to each other, which requires a spatial learning platform.
# Features
Astromap has two main features, 1) a planetarium homepage where the user can navigate through different constellations/stars and learn more about them and 2) a challenge mode, which is 10 questions with 7 alternating learning modes designed to test the user through a learning algorithm
<img width="1917" height="901" alt="ss2" src="https://github.com/user-attachments/assets/d41f1065-1fd0-4572-9933-b2640363315c" />
<img width="1917" height="900" alt="ss1" src="https://github.com/user-attachments/assets/52d0d362-bb2f-43f0-b87c-954ab18db253" />

# Learning algorithm
The learning algorithm takes into account 
- A popularity score, since new users will feel more comfortable learning about constellations/stars/asterisms that they are already familiar with, so questions with a higher popularity score will appear first to new users.
- Answer tracking, so the questions the user gets wrong will appear sooner than questions the user gets correct. This is to ensure there is spaced repetition which is also personal to each user, and they are able to improve upon their own terms
# Learning modes
The available learning modes are:
- Constellation recognition - A highlighted constellation appears, and the user has to choose the correct constellation from a list of options. 
- Constellation location - The user is prompted to find a specific constellation, and they have to select any star in that constellation to submit. 
- Star recognition - A circled star appears, and the user has to choose the correct star from a list of options. 
- Star location - The user is prompted to find a specific star and they must click on any star to submit. 
- Asterism drawing - The user is prompted to draw an asterism. Since asterisms do not have many stars in them, the user can just select each star in the given asterism to submit. 
- Asterism recognition - A highlighted asterism appears and the user selects the correct answer from a list of options. 
- Neighbouring constellations - A constellation appears, but the rest of the starmap is blacked out. The user is given a list of options and has to select all constellations which neighbour the highlighted constellation.
# Data Sources
The star + position database is the HYG star dataset https://www.astronexus.com/projects/hyg
The constellation lines data is taken from https://github.com/johanley/constellation-lines

