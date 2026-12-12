// Courses: masterclasses, comparison, syllabus and the enquiry form (sent to the studio app).
// Also renders course.html?c=offline|online, one masterclass on its own page.
(() => {
  function courseFacts(course) {
    return course.facts.map((f) => `<div class="course-fact">${factIcon(f.icon)}<span>${f.text}</span></div>`).join('');
  }

  function priceBoxes(course) {
    return `<div style="display:flex;flex-wrap:wrap;gap:12px">
      ${course.prices
        .map(
          (p) => `<div class="price-box">
            <p class="mono" style="margin:0;font-size:13px;color:#4A4570">${p.label}</p>
            <p class="display" style="margin:0;font-size:40px;line-height:1.1">${priceMarkup(p)}</p>
          </div>`
        )
        .join('')}
    </div>`;
  }

  // On courses.html the card links on to its own page; on that page (`single`) it offers a call instead.
  function courseCard(course, heading = 'h3', single = false) {
    return `<div id="${course.id}" class="course-card" style="background:${course.cardBg}">
      <div class="course-card__top">
        <span class="tag-dark" style="padding:7px 14px;font-weight:800">${course.tag}</span>
        <div style="width:96px">${mouldIcon({ ...course.mould, width: 96 })}</div>
      </div>
      <div>
        <${heading} class="display" style="margin:0 0 6px;font-size:clamp(32px, 3.4vw, 46px);line-height:1.02">${course.name}</${heading}>
        <p style="margin:0;color:#4A4570;font-size:18px">${course.subtitle}</p>
      </div>
      <div>${courseFacts(course)}</div>
      ${priceBoxes(course)}
      <div class="course-card__actions">
        ${single
          ? `<a href="${TEL_HREF}" class="btn btn-outline-white">Call<span class="course-card__phone"> ${PHONE}</span></a>`
          : `<a href="${ROUTES.course(course.id)}" class="btn btn-outline-white">See more info →</a>`}
        <a href="#enquiry" class="btn btn-dark" data-register="${course.id}">Register now →</a>
      </div>
    </div>`;
  }

  // ---------- one masterclass (course.html) ----------
  // The same card as on courses.html, as the page's heading, beside a photo of a past batch.
  function courseHero(course) {
    return `<div class="course-hero__card">
        <a href="${ROUTES.courses}" class="course-back">← All courses</a>
        ${courseCard(course, 'h1', true)}
      </div>
      <figure class="course-hero__photo">
        <img src="${course.photo.src}" alt="${course.photo.alt}" />
        <figcaption class="mono">OUR STUDENTS</figcaption>
      </figure>`;
  }

  // The comparison table with just this course's column (no header: the page is about this course),
  // leaving out what it doesn't include.
  function singleComparison(course) {
    const col = course.id === 'offline' ? 1 : 2;
    const rows = COMPARISON.filter((row) => row[col] !== '–')
      .map(
        (row, i) => `<div class="compare__row" role="row" style="background:${i % 2 === 0 ? '#FFFFFF' : 'transparent'}">
          <span role="cell" class="compare__label">${row[0]}</span>
          <span role="cell">${mark(row[col])}</span>
        </div>`
      )
      .join('');
    return rows;
  }

  // On course.html the masterclass is fixed: a hidden value and its name, not a dropdown.
  function fixCourseField(form, course) {
    form.querySelector('[data-field="course"] select').outerHTML = `<input type="hidden" name="course" value="${course.id}" />
      <div class="field__fixed">${course.name}</div>`;
  }

  function mark(value) {
    if (value === true) {
      return `<span style="display:flex;align-items:center">${checkIcon()}<span class="sr">Included</span></span>`;
    }
    return `<span style="font-weight:700;color:#4A4570">${value}</span>`;
  }

  function comparisonRows() {
    return COMPARISON.map(
      ([label, off, on], i) => `<div class="compare__row" role="row" style="background:${i % 2 === 0 ? '#FFFFFF' : 'transparent'}">
        <span role="cell" class="compare__label">${label}</span>
        <span role="cell">${mark(off)}</span>
        <span role="cell">${mark(on)}</span>
      </div>`
    ).join('');
  }

  function syllabusCards() {
    let n = 0;
    return SYLLABUS.map((group) => {
      const items = group.items
        .map((item) => {
          n += 1;
          return `<li><span class="display">${pad2(n)}</span><span>${item}</span></li>`;
        })
        .join('');
      return `<div class="syllabus__card">
        <p class="mono" style="margin:0 0 4px;font-size:13px;color:#4A4570">${group.range}</p>
        <h3 class="display" style="margin:0 0 12px;font-size:32px">${group.title}</h3>
        <ul>${items}</ul>
      </div>`;
    }).join('');
  }

  function audienceItems() {
    return AUDIENCE.map(
      (a) => `<div class="audience__item">
        <div style="flex:0 0 64px">${mouldIcon({ ...a.mould, level: 72, width: 64 })}</div>
        <div>
          <p class="display audience__title">${a.title}</p>
          <p style="margin:0;color:#4A4570;font-size:16px">${a.text}</p>
        </div>
      </div>`
    ).join('');
  }

  // ---------- enquiry form ----------
  function options(list, placeholder) {
    return `<option value="">${placeholder}</option>` + list.map((v) => `<option>${esc(v)}</option>`).join('');
  }

  function setupEnquiry() {
    const form = document.getElementById('enquiry-form');
    const region = document.getElementById('region-fields');
    const { country, course, phone } = form.elements;
    const sendBtn = form.querySelector('.enquiry-card__send');
    const note = form.querySelector('.enquiry-card__note');
    const isIndia = () => country.value === 'India';

    country.innerHTML = COUNTRIES.map((c) => `<option${c === 'India' ? ' selected' : ''}>${esc(c)}</option>`).join('');

    // India: state → district dropdowns. Elsewhere: free-text state and city.
    function renderRegion() {
      region.innerHTML = isIndia()
        ? `<label class="field" data-field="state"><span>State / UT</span>
             <select name="state" autocomplete="off">${options(Object.keys(INDIA_DISTRICTS), 'Select state')}</select></label>
           <label class="field" data-field="district"><span>District</span>
             <select name="district" autocomplete="off" disabled>${options([], 'Select state first')}</select></label>`
        : `<label class="field" data-field="state"><span>State / province</span>
             <input name="state" autocomplete="off" placeholder="Your state" /></label>
           <label class="field" data-field="district"><span>City / district</span>
             <input name="district" autocomplete="off" placeholder="Your city" /></label>`;
      phone.placeholder = isIndia() ? '+91' : 'With country code';
    }

    function setError(name, message) {
      const field = form.querySelector(`[data-field="${name}"]`);
      field.querySelector('em')?.remove();
      field.querySelector('input, select, textarea').setAttribute('aria-invalid', String(Boolean(message)));
      if (message) field.insertAdjacentHTML('beforeend', `<em>${message}</em>`);
    }

    renderRegion();
    country.addEventListener('change', renderRegion);
    region.addEventListener('change', (e) => {
      if (e.target.name !== 'state' || !isIndia()) return;
      const district = form.elements.district;
      const list = INDIA_DISTRICTS[e.target.value];
      district.innerHTML = options(list ?? [], list ? 'Select district' : 'Select state first');
      district.disabled = !list;
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = (name) => form.elements[name].value.trim();
      const digits = v('phone').replace(/[\s()-]/g, '');
      const phoneOk = isIndia() ? /^(\+?91)?[6-9]\d{9}$/.test(digits) : /^\+?\d{6,15}$/.test(digits);
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email'));
      const errors = {
        name: v('name') ? '' : 'Please tell us your name',
        state: v('state') ? '' : isIndia() ? 'Please choose your state' : 'Please enter your state',
        district: v('district') ? '' : isIndia() ? 'Please choose your district' : 'Please enter your city',
        phone: phoneOk ? '' : isIndia() ? 'Enter a 10-digit mobile number' : 'Enter your number with country code',
        email: emailOk ? '' : v('email') ? 'Please check your email address' : 'Please enter your email',
      };
      Object.entries(errors).forEach(([name, message]) => setError(name, message));
      const firstError = Object.keys(errors).find((name) => errors[name]);
      if (firstError) {
        form.elements[firstError].focus();
        note.textContent = '';
        return;
      }

      // Sent to the studio's app, where it shows up in the Enquiries list.
      // The email also goes in the message, so it shows even if the app doesn't store an email field.
      const message = [`Masterclass: ${COURSES[course.value].name}`, `Email: ${v('email')}`, v('notes')]
        .filter(Boolean)
        .join('\n');
      sendBtn.disabled = true;
      sendBtn.textContent = 'Sending…';
      note.classList.remove('is-error');
      note.textContent = '';
      try {
        const res = await fetch(ENQUIRY_API, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: v('name'),
            phone: digits,
            email: v('email'),
            country: v('country'),
            state: v('state'),
            district: v('district'),
            message,
            botcheck: v('botcheck'),
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw { serverMessage: data.error };
        form.reset();
        renderRegion();
        sendBtn.textContent = 'Sent! Send another →';
        note.textContent = 'Thank you! We’ve got your details and will call you soon.';
      } catch (err) {
        sendBtn.textContent = 'Send →';
        note.classList.add('is-error');
        // A network failure has no message from the app; don't show the browser's "Failed to fetch"
        note.textContent = err.serverMessage || 'Couldn’t send right now. Please try again, or call us.';
      } finally {
        sendBtn.disabled = false;
      }
    });

    // "Register now" picks that course and scrolls to the form.
    document.addEventListener('click', (e) => {
      const link = e.target.closest('[data-register]');
      if (!link) return;
      e.preventDefault();
      course.value = link.dataset.register;
      document.getElementById('enquiry').scrollIntoView({ behavior: 'smooth' });
    });

    // courses.html#online / #offline preselects that course (course.html's course is fixed).
    const syncFromHash = () => {
      if (course.tagName !== 'SELECT') return;
      if (location.hash === '#online' || location.hash === '#offline') course.value = location.hash.slice(1);
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
  }

  function renderCourse(course) {
    if (!course) {
      location.replace(ROUTES.courses);
      return;
    }
    document.title = `${course.name} — Prajkta Resin World`;
    document.getElementById('course-hero').innerHTML = courseHero(course);
    document.getElementById('compare').innerHTML = singleComparison(course);
    document.getElementById('syllabus').innerHTML = syllabusCards();
    document.getElementById('audience').innerHTML = audienceItems();
    fixCourseField(document.getElementById('enquiry-form'), course);
    setupEnquiry();
  }

  // course.html?c=offline|online shows one masterclass; courses.html shows both.
  if (document.getElementById('course-hero')) {
    bootPage(() => renderCourse(COURSES[new URLSearchParams(location.search).get('c')]));
    return;
  }

  bootPage(() => {
    document.getElementById('courses').innerHTML = courseCard(COURSES.offline) + courseCard(COURSES.online);
    document.getElementById('compare').insertAdjacentHTML('beforeend', comparisonRows());
    document.getElementById('syllabus').innerHTML = syllabusCards();
    document.getElementById('audience').innerHTML = audienceItems();
    setupEnquiry();
  });
})();
