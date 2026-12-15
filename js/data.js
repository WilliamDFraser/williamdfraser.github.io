---
# Jekyll turns the YAML in _data/ into this JavaScript module when it builds the site.
---
export const DATA = {
  profile: {{ site.data.profile | jsonify }},
  skills: {{ site.data.skills | jsonify }},
  projects: {{ site.data.projects | jsonify }},
  experience: {{ site.data.experience | jsonify }},
  contact: {{ site.data.contact | jsonify }}
};
