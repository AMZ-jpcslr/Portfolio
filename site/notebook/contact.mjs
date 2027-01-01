export const contactEmail = 'yomasan55@gmail.com';
export const githubUrl = 'https://github.com/AMZ-jpcslr';

const lead = '選考や制作についてのご連絡は、メールでお気軽にどうぞ。';

export function renderContactLinks() {
  return `<ul class="contact-links">
      <li><a class="contact-mail" href="mailto:${contactEmail}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><rect x="3" y="5.5" width="18" height="13" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.8 7l8.2 6.2L20.2 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg><span class="contact-kind">メール</span><span class="contact-value">${contactEmail.replace('@', '<wbr>@')}</span></a></li>
      <li><a class="contact-github" href="${githubUrl}"><img src="/notebook/icons/github.svg" alt="" width="18" height="18"><span class="contact-kind">GitHub</span><span class="contact-value">AMZ-jpcslr <span aria-hidden="true">↗</span></span></a></li>
    </ul>`;
}

// The contact page at /contact/.
export function renderContactPage(gearRule) {
  return `<section id="contact" class="contact contact-page paper-width" aria-labelledby="contact-title" tabindex="-1">
    <header class="page-head"><h1 id="contact-title">連絡先</h1><span lang="en">Contact</span>${gearRule}</header>
    <div class="wave-figure"><span class="portrait-paper" aria-hidden="true"></span><img src="/assets/workshop/wave.webp" alt="手を振るからくり修理屋" width="689" height="887"></div>
    <div class="contact-body">
      <p>${lead}</p>
      ${renderContactLinks()}
    </div>
  </section>`;
}

// About: a section in the same notebook flow as 資格 and ツール使用歴.
export function renderAboutContact() {
  return `<section class="bio-section bio-contact" aria-labelledby="contact">
      <h2 id="contact">連絡先</h2>
      <p>${lead}</p>
      ${renderContactLinks()}
    </section>`;
}
