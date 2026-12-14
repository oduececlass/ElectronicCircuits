# Electronic Circuits

[Course home](index.html) · [Homework](homework/index.html) · [VectraSPICE](vectraspice/index.html) · [Student tutorial](vectraspice/docs/VectraSPICE-Student-Tutorial.docx)

This static course pairs eight interactive modules with eight homework assignments. Each module links to its assignment. Students can also open circuit examples in VectraSPICE.

| Topic | Lesson | Assignment |
| --- | --- | --- |
| Operational amplifiers | [Module 1](modules/module1.html) | [Homework 1](homework/hw1.html) |
| Semiconductor foundations | [Module 2](modules/module2.html) | [Homework 2](homework/hw2.html) |
| Diode circuits | [Module 3](modules/module3.html) | [Homework 3](homework/hw3.html) |
| MOSFET foundations | [Module 4](modules/module4.html) | [Homework 4](homework/hw4.html) |
| MOSFET DC circuits | [Module 5](modules/module5.html) | [Homework 5](homework/hw5.html) |
| Bipolar junction transistors | [Module 6](modules/module6.html) | [Homework 6](homework/hw6.html) |
| Transistor amplifiers | [Module 7](modules/module7.html) | [Homework 7](homework/hw7.html) |
| Amplifier configurations | [Module 8](modules/module8.html) | [Homework 8](homework/hw8.html) |

## Preview locally

Run `python -m http.server 8000 --bind 127.0.0.1` in this directory, then open [the local course](http://127.0.0.1:8000/). The pages use relative paths. No build step is required.

## Publish on GitHub Pages

1. Use this directory as the repository root. Commit `index.html`, `modules/`, `homework/`, `vectraspice/`, `assets/`, `.nojekyll`, `.gitignore` and this README together. Keep the file names and capitalization intact.
2. In the repository's **Settings → Pages**, select **Deploy from a branch**, choose the branch containing these files and select **/(root)**. Save the settings.
3. Open the published home page. Follow a module link, open the matching assignment and load a circuit in VectraSPICE. Check that the videos play and the progress download works.

The `assets/` directory contains shared course scripts, styles, diagrams, circuit files and export libraries. The `vectraspice/` directory includes the simulator, its student guide, videos and license notices.

## Saving and submitting work

- Choose **Save progress (JSON)** for an editable backup of the current module or homework. Use **Open JSON / ZIP** in the same assignment to resume.
- When ready, choose **Final submission (ZIP)**, review the preview and select **Save submission ZIP**. Each ZIP contains the complete JSON and a PDF of the same work.
- Upload the entire ZIP to the matching Canvas assignment. The site only saves files. It does not send them to Canvas.

## Student work and privacy

- Before moving to a different site or browser, download progress JSON files and keep the originals. Saved work and tutor preferences may be separate on a new site. Check imported work before continuing. Students using the optional AI tutor may need to enter their own key again.
- Keep credentials, instructor tools, grading materials and student responses outside this public folder. Review staged files before posting. The homepage has a browser password prompt. It remembers access in the current tab when session storage is available. Select **Lock homepage** in the footer when finished on a shared computer. The simulator has its own launch prompt. Direct links to modules, homework and lab files still work independently. Use hosting with server-side access controls for private materials.
- The AI tutor and externally hosted media require network access. The site does not collect assignment submissions. Students should follow the upload instructions in each assignment.

## Credits

VectraSPICE was developed by Dr. Gon Namkoong at Old Dominion University. Its simulation engine uses ngspice 46. Retain the [simulator notices](vectraspice/THIRD-PARTY-NOTICES.txt) and [export library notices](assets/vendor/submission/README.txt) with the course.

