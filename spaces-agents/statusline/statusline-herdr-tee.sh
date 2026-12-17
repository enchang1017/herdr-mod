#!/bin/sh
payload=$(cat)
out_dir="$HOME/.claude/herdr-usage"
talk_filter='[inputs | fromjson? | select((.type == "user" or .type == "assistant") and .isMeta != true and .isSidechain != true) | {type, c: .message.content}] as $m
| ([$m[] | select(.type == "user") | (if (.c | type) == "string" then .c else ([.c[]? | select(.type == "text") | .text] | join(" ")) end) | gsub("^\\s+|\\s+$"; "") | select(length > 0 and (startswith("<") | not) and (startswith("[Request interrupted") | not))] | last) as $p
| ([$m[] | select(.type == "assistant") | .c[]? | select(.type == "text") | .text | gsub("^\\s+|\\s+$"; "") | select(length > 0)] | last) as $r
| {prompt: (if $p then ($p | gsub("\\s+"; " ") | .[0:200]) else null end), reply: (if $r then ($r | split("\n") | map(gsub("^[#>*\\s-]+"; "") | select(length > 0)) | first // null | if . then .[0:200] else null end) else null end)}'
activity_filter='[inputs | fromjson? | select(.type == "assistant") | .message.content[]? | select(.type == "tool_use" or .type == "text")] | last | select(.type == "tool_use") | {tool: .name, target: ((.input.file_path // .input.notebook_path // .input.path // .input.command // .input.pattern // .input.description // .input.url // .input.query // "") | tostring | .[0:120])}'
limits_filter='def newest($a; $b):
  if $a == null then $b elif $b == null then $a
  else (($a.resets_at // 0) - ($b.resets_at // 0)) as $d
  | if $d > 60 then $a elif $d < -60 then $b
    elif ($a.used_percentage // 0) > ($b.used_percentage // 0) then $a else $b end end;
def live: if . != null and (.resets_at // 0) > now then .used_percentage else null end;
. as $in | ($prev.rate_limits // {}) as $old | ($in.rate_limits // {}) as $new
| {five_hour: newest($old.five_hour; $new.five_hour), seven_day: newest($old.seven_day; $new.seven_day)} as $best
| (all("five_hour", "seven_day"; . as $k | ($best[$k] | live) as $p | $p == null or $p == ($new[$k] | live))) as $fresh
| {updated_at: (if $fresh then now else $prev.updated_at end), session_id: (if $fresh then $in.session_id else $prev.session_id end), rate_limits: ($new + $best)}'
next_file="$out_dir/next-statusline"
if [ -n "$payload" ] && command -v jq >/dev/null 2>&1; then
  mkdir -p "$out_dir/sessions" 2>/dev/null
  case "$payload" in
    *'"rate_limits"'*)
      tmp="$out_dir/.latest.$$"
      prev=$(jq -c 'objects' "$out_dir/latest.json" 2>/dev/null)
      [ -n "$prev" ] || prev='{}'
      printf '%s' "$payload" | jq -c --argjson prev "$prev" "$limits_filter" > "$tmp" 2>/dev/null && mv -f "$tmp" "$out_dir/latest.json" || rm -f "$tmp"
      ;;
  esac
  sid=$(printf '%s' "$payload" | jq -r '.session_id // empty' 2>/dev/null)
  case "$sid" in
    ''|*[!A-Za-z0-9-]*) ;;
    *)
      tmp="$out_dir/sessions/.$sid.$$"
      act=null
      talk=''
      tp=$(printf '%s' "$payload" | jq -r '.transcript_path // empty' 2>/dev/null)
      if [ -f "$tp" ]; then
        act=$(tail -n 80 "$tp" | jq -Rnc "$activity_filter" 2>/dev/null)
        [ -n "$act" ] || act=null
        talk=$(tail -n 200 "$tp" | jq -Rnc "$talk_filter" 2>/dev/null)
      fi
      [ -n "$talk" ] || talk='{}'
      printf '%s' "$payload" | jq -c --argjson act "$act" --argjson talk "$talk" '{updated_at: now, session_id, context_window, model: .model.display_name, cost: (if .cost then {usd: .cost.total_cost_usd, added: .cost.total_lines_added, removed: .cost.total_lines_removed} else null end), activity: $act, prompt: $talk.prompt, reply: $talk.reply}' > "$tmp" 2>/dev/null && mv -f "$tmp" "$out_dir/sessions/$sid.json" || rm -f "$tmp"
      ;;
  esac
fi
if [ -s "$next_file" ]; then
  printf '%s' "$payload" | /bin/sh -c "$(cat "$next_file")"
fi
