(function () {
  "use strict";

  function formatDiff(val) {
    if (val > 0) return "+" + val;
    return String(val);
  }

  function diffClass(val) {
    if (val > 0) return "pos";
    if (val < 0) return "neg";
    return "even";
  }

  function formatRecord(t) {
    var rec = t.Wins + "-" + t.Losses;
    if (t.Ties > 0) rec += "-" + t.Ties;
    return rec;
  }

  function formatStreak(streak) {
    if (!streak || streak === 0) return null;
    if (streak > 0) return { text: "W" + streak, cls: "hot" };
    return { text: "L" + Math.abs(streak), cls: "cold" };
  }

  function teamStatus(t) {
    if (t.ClinchedBye) return { key: "clinched", label: "Clinched Bye" };
    if (t.ClinchedDivision) return { key: "clinched", label: "Clinched Div" };
    if (t.ClinchedWildCard) return { key: "clinched", label: "Clinched WC" };
    if (t.EliminatedFromPlayoffContention) return { key: "eliminated", label: "Eliminated" };
    return null;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function buildEntry(entryDef, teamMap) {
    var teams = [];
    var wins = 0;
    var losses = 0;
    var ties = 0;
    var games = 0;
    var diff = 0;

    entryDef.teams.forEach(function (abbr) {
      var t = teamMap[abbr];
      if (!t) return;
      var w = Number(t.Wins) || 0;
      var l = Number(t.Losses) || 0;
      var ti = Number(t.Ties) || 0;
      var net = Number(t.NetPoints) || 0;
      wins += w;
      losses += l;
      ties += ti;
      games += w + l + ti;
      diff += net;
      teams.push(t);
    });

    // Sort a manager's NFL teams by wins desc, then point diff desc
    teams.sort(function (a, b) {
      if (b.Wins !== a.Wins) return b.Wins - a.Wins;
      return b.NetPoints - a.NetPoints;
    });

    var winPct = games > 0 ? (wins + 0.5 * ties) / games : 0;

    return {
      name: entryDef.name,
      isUndrafted: Boolean(entryDef.isUndrafted),
      teams: teams,
      wins: wins,
      losses: losses,
      ties: ties,
      games: games,
      diff: diff,
      winPct: winPct
    };
  }

  function sortEntries(list, mode) {
    return list.slice().sort(function (a, b) {
      if (mode === "diff") {
        if (b.diff !== a.diff) return b.diff - a.diff;
        if (b.wins !== a.wins) return b.wins - a.wins;
        return b.ties - a.ties;
      }
      if (mode === "pct") {
        if (b.winPct !== a.winPct) return b.winPct - a.winPct;
        if (b.wins !== a.wins) return b.wins - a.wins;
        return b.diff - a.diff;
      }
      // Default official pool tiebreakers: Wins -> Differential -> Ties/Footjobs
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (b.diff !== a.diff) return b.diff - a.diff;
      return b.ties - a.ties;
    });
  }

  function renderTeamChip(t) {
    var abbr = t.Team;
    var rec = formatRecord(t);
    var streak = formatStreak(Number(t.Streak) || 0);
    var status = teamStatus(t);
    var statusDot = status
      ? '<span class="team-status-dot ' + status.key + '" title="' + escapeHtml(status.label) + '"></span>'
      : "";
    var streakHtml = streak
      ? '<span class="team-streak ' + streak.cls + '">' + streak.text + "</span>"
      : "";

    return (
      '<div class="team-chip" title="' + escapeHtml(t.Name + " (" + rec + ")") + '">' +
        statusDot +
        '<img class="team-logo" src="./Logos/' + abbr.toLowerCase() + '.png" alt="' + escapeHtml(t.Name) + '" loading="lazy" />' +
        '<div class="team-rec-stack">' +
          '<div class="team-rec-line">' +
            '<span class="team-abbr">' + escapeHtml(abbr) + "</span>" +
            streakHtml +
          "</div>" +
          '<span class="team-record">' + escapeHtml(rec) + "</span>" +
        "</div>" +
      "</div>"
    );
  }

  function renderDetailRow(t) {
    var rec = formatRecord(t);
    var net = Number(t.NetPoints) || 0;
    var pf = Number(t.PointsFor) || 0;
    var pa = Number(t.PointsAgainst) || 0;
    var homeRec = (t.HomeWins || 0) + "-" + (t.HomeLosses || 0) + (t.HomeTies ? "-" + t.HomeTies : "");
    var awayRec = (t.AwayWins || 0) + "-" + (t.AwayLosses || 0) + (t.AwayTies ? "-" + t.AwayTies : "");
    var status = teamStatus(t);
    var statusBadge = status
      ? '<span class="status-tag ' + status.key + '">' + escapeHtml(status.label) + "</span>"
      : "";

    return (
      '<div class="detail-team-row">' +
        '<img class="detail-logo" src="./Logos/' + t.Team.toLowerCase() + '.png" alt="' + escapeHtml(t.Name) + '" loading="lazy" />' +
        '<div class="detail-team-info">' +
          '<div class="detail-team-name">' +
            "<span>" + escapeHtml(t.Name) + "</span>" +
            statusBadge +
          "</div>" +
          '<div class="detail-team-splits">' +
            '<span class="split-item">PF ' + pf + "</span>" +
            '<span class="split-item">PA ' + pa + "</span>" +
            '<span class="split-item">Home ' + homeRec + "</span>" +
            '<span class="split-item">Away ' + awayRec + "</span>" +
          "</div>" +
        "</div>" +
        '<div class="detail-team-nums">' +
          '<div class="detail-rec">' + escapeHtml(rec) + "</div>" +
          '<div class="detail-net ' + diffClass(net) + '">' + formatDiff(net) + "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function renderCard(entry, rank, leaderWins, tieLabel, tieShort, isExpanded) {
    var rankCls = "entry-rank";
    var rankText = String(rank);
    if (entry.isUndrafted) {
      rankCls += " rank-undrafted";
      rankText = "—";
    } else if (rank === 1) {
      rankCls += " rank-1";
    } else if (rank === 2) {
      rankCls += " rank-2";
    } else if (rank === 3) {
      rankCls += " rank-3";
    }

    var gbHtml = "";
    if (!entry.isUndrafted) {
      var behind = leaderWins - entry.wins;
      if (rank === 1 && behind === 0) {
        gbHtml = '<span class="gb-tag is-leader">Leader</span>';
      } else if (behind === 0) {
        gbHtml = '<span class="gb-tag">Tied 1st</span>';
      } else {
        gbHtml = '<span class="gb-tag">-' + behind + " GB</span>";
      }
    }

    var teamsHtml = entry.teams.map(renderTeamChip).join("");
    var detailsHtml = entry.teams.map(renderDetailRow).join("");
    var dCls = diffClass(entry.diff);
    var cardCls = "entry-card" + (entry.isUndrafted ? " is-undrafted" : "") + (isExpanded ? " is-expanded" : "");
    var pctStr = entry.winPct.toFixed(3).replace(/^0/, "");

    return (
      '<article class="' + cardCls + '" data-entry="' + escapeHtml(entry.name) + '">' +
        '<button type="button" class="entry-main" aria-expanded="' + (isExpanded ? "true" : "false") + '">' +
          '<span class="' + rankCls + '" aria-label="' + (entry.isUndrafted ? "Undrafted" : "Rank " + rank) + '">' + rankText + "</span>" +
          '<div class="entry-owner">' +
            '<div class="owner-name-row">' +
              '<span class="owner-name">' + escapeHtml(entry.name) + "</span>" +
              gbHtml +
            "</div>" +
            '<div class="owner-submeta">' +
              '<span class="mobile-only-stat diff-pill ' + dCls + '">Diff ' + formatDiff(entry.diff) + "</span>" +
              "<span>" + entry.games + "G &middot; " + pctStr + "</span>" +
              '<span class="mobile-only-stat">' + entry.ties + " " + escapeHtml(tieShort) + "</span>" +
            "</div>" +
          "</div>" +
          '<div class="entry-teams">' + teamsHtml + "</div>" +
          '<div class="entry-stats">' +
            '<div class="stat-wins" aria-label="' + entry.wins + ' total wins">' +
              '<span class="wins-num">' + entry.wins + "</span>" +
              '<span class="wins-unit">W</span>' +
            "</div>" +
            '<div class="stat-desktop-only stat-diff-col">' +
              '<span class="stat-col-val diff-pill ' + dCls + '">' + formatDiff(entry.diff) + "</span>" +
              '<span class="stat-col-sub">Diff</span>' +
            "</div>" +
            '<div class="stat-desktop-only stat-ties-col">' +
              '<span class="stat-col-val">' + entry.ties + "</span>" +
              '<span class="stat-col-sub">' + escapeHtml(tieLabel) + "</span>" +
            "</div>" +
            '<span class="expand-chevron" aria-hidden="true">' +
              '<svg width="16" height="16" viewBox="0 0 16 16" fill="none">' +
                '<path d="M4 6L8 10L12 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
              "</svg>" +
            "</span>" +
          "</div>" +
        "</button>" +
        '<div class="entry-details">' +
          '<div class="detail-grid">' + detailsHtml + "</div>" +
        "</div>" +
      "</article>"
    );
  }

  window.renderPoolStandings = function (config) {
    if (typeof data === "undefined" || !Array.isArray(data)) {
      var errEl = document.getElementById("datalist");
      if (errEl) {
        errEl.innerHTML = '<p style="padding:24px;text-align:center;color:#64748b;">Standings data unavailable.</p>';
      }
      return;
    }

    var teamMap = {};
    var maxTeamGames = 0;
    data.forEach(function (t) {
      teamMap[t.Team] = t;
      var g = (Number(t.Wins) || 0) + (Number(t.Losses) || 0) + (Number(t.Ties) || 0);
      if (g > maxTeamGames) maxTeamGames = g;
    });

    var entries = config.entries.map(function (e) {
      return buildEntry(e, teamMap);
    });
    var undraftedEntry = config.undrafted
      ? buildEntry({ name: "Undrafted", teams: config.undrafted, isUndrafted: true }, teamMap)
      : null;

    var tieLabel = config.tieLabel || "Ties";
    var tieShort = config.tieShort || tieLabel;
    var currentSort = "standings";
    var expandedSet = {};

    // Compute leader from official standings order
    var officialOrder = sortEntries(entries, "standings");
    var leader = officialOrder[0];

    var summaryEl = document.getElementById("pool-summary");
    if (summaryEl && leader) {
      var second = officialOrder[1];
      var leadMargin = second ? leader.wins - second.wins : 0;
      var leadNote = leadMargin > 0 ? " (+" + leadMargin + ")" : " (Tied)";
      summaryEl.innerHTML =
        '<div class="summary-item">' +
          '<span class="summary-label">Leader</span>' +
          '<span class="summary-value">' + escapeHtml(leader.name) + " &middot; " + leader.wins + "W" + leadNote + "</span>" +
        "</div>" +
        '<div class="summary-item">' +
          '<span class="summary-label">Season</span>' +
          '<span class="summary-value">' + maxTeamGames + " / 17 Games</span>" +
        "</div>";
    }

    var tieColHeader = document.getElementById("col-tie-label");
    if (tieColHeader) {
      tieColHeader.textContent = tieLabel;
    }

    function render() {
      var sorted = sortEntries(entries, currentSort);
      var leaderWins = officialOrder.length ? officialOrder[0].wins : 0;

      var html = '<div class="standings-list">';
      sorted.forEach(function (entry, idx) {
        html += renderCard(entry, idx + 1, leaderWins, tieLabel, tieShort, Boolean(expandedSet[entry.name]));
      });
      html += "</div>";

      if (undraftedEntry) {
        html += '<div class="section-divider">Undrafted Teams</div>';
        html += '<div class="standings-list">';
        html += renderCard(undraftedEntry, 0, leaderWins, tieLabel, tieShort, Boolean(expandedSet[undraftedEntry.name]));
        html += "</div>";
      }

      var container = document.getElementById("datalist");
      container.innerHTML = html;

      // Wire expand/collapse toggles
      var buttons = container.querySelectorAll(".entry-main");
      buttons.forEach(function (btn) {
        btn.addEventListener("click", function () {
          var card = btn.closest(".entry-card");
          var name = card.getAttribute("data-entry");
          var willExpand = !card.classList.contains("is-expanded");
          card.classList.toggle("is-expanded", willExpand);
          btn.setAttribute("aria-expanded", willExpand ? "true" : "false");
          if (willExpand) {
            expandedSet[name] = true;
          } else {
            delete expandedSet[name];
          }
        });
      });
    }

    // Wire sort buttons
    var sortBtns = document.querySelectorAll(".sort-btn");
    sortBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var mode = btn.getAttribute("data-sort");
        if (!mode || mode === currentSort) return;
        currentSort = mode;
        sortBtns.forEach(function (b) {
          b.classList.toggle("active", b === btn);
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        render();
      });
    });

    render();
  };
})();
