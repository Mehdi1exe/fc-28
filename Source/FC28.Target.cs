using UnrealBuildTool;
using System.Collections.Generic;

public class FC28Target : TargetRules
{
    public FC28Target(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.V5;
        ExtraModuleNames.Add("FC28");
    }
}
