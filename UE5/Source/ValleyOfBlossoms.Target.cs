using UnrealBuildTool;

public class ValleyOfBlossomsTarget : TargetRules
{
    public ValleyOfBlossomsTarget(TargetInfo target) : base(target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.V5;
        IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_5;
        ExtraModuleNames.Add("WindValley");
    }
}
